export const validationPatterns = {
  charactersOnly: /^[A-Za-z\s]+$/,

  numericOnly: /^\d+$/,
  IPV4_PATTERN:
    /^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)$/,

  domain:
    /^(?=.{1,253}$)(?!-)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/,

  url: /^https?:\/\/(?:(?:\d{1,3}\.){3}\d{1,3}|(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63})(?::\d{1,5})?(?:[/?#][^\s]*)?$/i,
  emailOnly: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
};

export function validateHTTPOrigin(value: string) {
  try {
    const url = new URL(value);
    if (/^https?:\/\//i.test(value) && url.hostname && !url.username && !url.password && !url.hash) return true;
  } catch {
    // Invalid URL.
  }
  return "Enter an HTTP or HTTPS origin, including its port when needed.";
}
