export async function verifySession(request, authelia, service) {
  const response = await fetch(
    `${authelia.url}/api/authz/forward-auth`,
    {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),

      headers: {
        "Cookie": request.headers.cookie ?? "",
        "X-Forwarded-Host": service.domain,
        "X-Forwarded-Proto": "https",
        "X-Forwarded-URI": request.url,
        "X-Forwarded-Method": request.method,
        "X-Forwarded-For": request.ip,
      },
    }
  );

  const username = response.headers.get("remote-user");

  const result = {
    status: response.status,

    authenticated: response.ok && Boolean(username),

    username,

    groups: (response.headers.get("remote-groups") ?? "")
      .split(",")
      .map(group => group.trim())
      .filter(Boolean),

    loginUrl: response.headers.get("location"),
  };

  await response.body?.cancel();

  return result;
}
