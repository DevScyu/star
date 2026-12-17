package fingerprint

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/netip"
	"strings"
	"sync"
	"time"
)

type exitList struct {
	sync.Mutex
	client     *http.Client
	addresses  map[netip.Addr]struct{}
	fetched    time.Time
	refreshing bool
}

func (l *exitList) download() (map[netip.Addr]struct{}, error) {
	ctx, cancel := context.WithTimeout(context.Background(), time.Second*15)
	defer cancel()

	request, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://check.torproject.org/torbulkexitlist", nil)
	if err != nil {
		return nil, err
	}

	response, err := l.client.Do(request)
	if err != nil {
		return nil, err
	}

	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected status %d", response.StatusCode)
	}

	addresses := map[netip.Addr]struct{}{}
	scanner := bufio.NewScanner(io.LimitReader(response.Body, 1024*1024*4))

	for scanner.Scan() {
		addr, err := netip.ParseAddr(strings.TrimSpace(scanner.Text()))
		if err == nil {
			addresses[addr.Unmap()] = struct{}{}
		}
	}

	return addresses, scanner.Err()
}

func (l *exitList) refresh() {
	addresses, err := l.download()

	l.Lock()
	defer l.Unlock()

	l.refreshing = false
	l.fetched = time.Now()

	if err != nil {
		slog.Warn("failed to refresh tor exit list", "err", err)
		return
	}

	l.addresses = addresses
}

func (l *exitList) Contains(ip string) *bool {
	l.Lock()
	defer l.Unlock()

	if !l.refreshing && time.Since(l.fetched) > time.Hour {
		l.refreshing = true
		go l.refresh()
	}

	addr, err := netip.ParseAddr(ip)
	if l.addresses == nil || err != nil {
		return nil
	}

	_, found := l.addresses[addr.Unmap()]
	return new(found)
}
