export function rewriteRequestHeaders(request, headers) {
  const result = { ...headers };

  // Remove untrusted identity headers.
  for (const name of Object.keys(result)) {
    if (name.toLowerCase().startsWith("remote-")) {
      delete result[name];
    }
  }

  // Remove client-controlled connection directives.
  delete result["connection"];

  // Inject verified identity.
  if (request.session?.authenticated) {
    result["remote-user"] = request.session.username;
    result["remote-groups"] = request.session.groups.join(",");

    if (request.session.uuid) {
      result["remote-uuid"] = request.session.uuid;
    }
  }  
  return result; 
}
