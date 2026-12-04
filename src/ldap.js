import { Client } from "ldapts";
import { readFile } from "node:fs/promises";

export async function resolveUUID(ldap, username) {
  const password = (
    await readFile(ldap.passwordFile, "utf8")
  ).trimEnd();

  if (!password)
    throw new Error("Empty LDAP password");

  const client = new Client({
    url: ldap.url,
    timeout: 5000,
    connectTimeout: 5000,
  });

  try {
    await client.bind(ldap.bindDN, password);

    const { searchEntries } = await client.search(
      ldap.baseDN,
      {
        scope: "sub",

        filter:
          `(${ldap.usernameAttribute}=${escapeFilter(username)})`,

        attributes: [ldap.uuidAttribute],
      }
    );

    if (searchEntries.length === 0)
      return null;

    if (searchEntries.length !== 1)
      throw new Error("Ambiguous LDAP identity");

    const uuid = searchEntries[0][ldap.uuidAttribute];

    if (typeof uuid !== "string" || !uuid)
      throw new Error("Missing LDAP UUID");

    return uuid;

  } finally {
    await client.unbind();
  }
}

function escapeFilter(value) {
  return value.replace(/[\\*()\0]/g, char =>
    "\\" + char.charCodeAt(0).toString(16).padStart(2, "0")
  );
}
