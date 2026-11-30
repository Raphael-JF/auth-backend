export function canAccess(session, service) {
  if (!session.authenticated)
    return false;

  if (!Array.isArray(service.allowedGroups))
    return false;

  return service.allowedGroups.some(
    group => session.groups.includes(group)
  );
}
