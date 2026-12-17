export const hash = (input: string | ArrayLike<number>): string => {
  let first = 0xdeadbeef ^ input.length;
  let second = 0x41c6ce57 ^ input.length;

  for (let index = 0; index < input.length; index++) {
    const code =
      typeof input === "string" ? input.charCodeAt(index) : input[index];

    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }

  first =
    Math.imul(first ^ (first >>> 16), 2246822507) ^
    Math.imul(second ^ (second >>> 13), 3266489909);
  second =
    Math.imul(second ^ (second >>> 16), 2246822507) ^
    Math.imul(first ^ (first >>> 13), 3266489909);

  return [second, first]
    .map((part) => (part >>> 0).toString(16).padStart(8, "0"))
    .join("");
};
