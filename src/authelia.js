export async function verifySession(request, authelia, service) {
  const response = await fetch(
    `${authelia.url}/api/authz/forward-auth`,
    {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),

      headers: {
        "cookie": request.headers.cookie ?? "",
        "x-forwarded-host": service.domain,
        "x-forwarded-proto": "https",
        "x-forwarded-uri": request.url,
        "x-forwarded-method": request.method,
        "x-forwarded-for": request.ip,
      },
    }
  );

  const username = response.headers.get("remote-user");

  const result = {
    status: response.status,

    authenticated: response.ok && Boolean(username),
    authenticationRequired: [302, 303, 401].includes(response.status),

    username,

    groups: (response.headers.get("remote-groups") ?? "")
      .split(",")
      .map(group => group.trim())
      .filter(Boolean),

    uuid: response.headers.get("remote-uuid"),
    loginUrl: response.headers.get("location"),
  };

  await response.body?.cancel();

  if (
    !result.authenticated &&
    !result.authenticationRequired &&
    result.status !== 403
  ) {
    throw new Error(
      `Unexpected Authelia response: ${result.status}`
    );
  }

  return result;
}
