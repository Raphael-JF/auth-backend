function removeCookie(header, name) {
  return header
    .split(";")
    .map(cookie => cookie.trim())
    .filter(cookie => cookie.split("=")[0].trim() !== name)
    .join("; ");
}

export function rewriteRequestHeaders(
  request,
  headers,
  cookieName,
  service
) {
  const result = { ...headers };

  // Remove untrusted identity headers.
  for (const name of Object.keys(result)) {
    const lower = name.toLowerCase();

    if (
      lower.startsWith("remote-") ||
      lower.startsWith("x-forwarded-") ||
      lower === "forwarded" ||
      lower === "x-real-ip" ||
      lower === "connection"
    ) {
      delete result[name];
    }
  }


  // Remove Authelia session cookie.
  if (result["cookie"]) {
    const cookies = removeCookie(result["cookie"], cookieName);

    if (cookies)
      result["cookie"] = cookies;
    else
      delete result["cookie"];
  }


  result["x-forwarded-for"] = request.ip;
  result["x-forwarded-host"] = service.domain;
  result["x-forwarded-proto"] = "https";
  result["x-forwarded-port"] = "443";
  result["host"] = service.domain;

  // Inject verified identity.
  if (request.session?.authorized) {
    result["remote-user"] = request.session.username;
    result["remote-groups"] = request.session.groups.join(",");

    if (request.session.uuid) {
      result["remote-uuid"] = request.session.uuid;
    }

  }


  return result;
}

export function rewriteResponseHeaders(headers, cookieName) {
  const result = { ...headers };

  if (result["set-cookie"]) {
    const cookies = [result["set-cookie"]].flat();

    const filtered = cookies.filter(cookie => {
      const name = cookie.split("=")[0].trim();

      return name !== cookieName;
    });

    if (filtered.length > 0)
      result["set-cookie"] = filtered;
    else
      delete result["set-cookie"];
  }

  return result;
}
