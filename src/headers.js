function removeCookie(header, name) {
  return header
    .split(";")
    .map(cookie => cookie.trim())
    .filter(cookie => cookie.split("=")[0].trim() !== name)
    .join("; ");
}

export function rewriteRequestHeaders(request, headers, cookieName) {
  const result = { ...headers };

  // Remove untrusted identity headers.
  for (const name of Object.keys(result)) {
    if (name.toLowerCase().startsWith("remote-")) {
      delete result[name];
    }
  }

  delete result["connection"];

  // Remove Authelia session cookie.
  if (result["cookie"]) {
    const cookies = removeCookie(result["cookie"], cookieName);

    if (cookies)
      result["cookie"] = cookies;
    else
      delete result["cookie"];
  }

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
  console.log({
    cookieName,
    setCookie: headers["set-cookie"],
  });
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
