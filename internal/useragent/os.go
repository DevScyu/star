package useragent

func GetOS(ua string) string {
	return string(parser.Parse(ua).OS())
}
