export function isValidLoginUrl(loginUrl, authelia) {
  if (!loginUrl)
    return false;

  try {
    const target = new URL(loginUrl);
    const portal = new URL(authelia.portalUrl);

    return (
      target.protocol === "https:" &&
      target.origin === portal.origin &&
      !target.username &&
      !target.password
    );
  } catch {
    return false;
  }
}
