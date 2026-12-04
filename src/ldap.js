import { Client } from "ldapts";
import { readFile } from "node:fs/promises";

let clientPromise = null;

const uuidCache = new Map();
const CACHE_TTL = 5 * 60 * 1000;
const CACHE_MAX_SIZE = 1000;

async function connect(ldap) {
  const password = (
    await readFile(ldap.passwordFile, "utf8")
  ).trimEnd();

  if (!password)
    throw new Error("Empty LDAP password");

  const client = new Client({
    url: ldap.url,
    timeout: 5000,
    connectTimeout: 5000,
    autoRebind: true,
  });

  try {
    await client.bind(ldap.bindDN, password);
    return client;
  } catch (error) {
    await client.unbind().catch(() => {});
    throw error;
  }
}

function getClient(ldap) {
  if (!clientPromise) {
    clientPromise = connect(ldap).catch(error => {
      clientPromise = null;
      throw error;
    });
  }

  return clientPromise;
}

export async function resolveUUID(ldap, username) {
  const cached = uuidCache.get(username);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.uuid;
  }

  uuidCache.delete(username);

  const client = await getClient(ldap);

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

  // Limit cache size
  if (uuidCache.size >= CACHE_MAX_SIZE) {
    uuidCache.delete(uuidCache.keys().next().value);
  }

  uuidCache.set(username, {
    uuid,
    expiresAt: Date.now() + CACHE_TTL,
  });

  return uuid;
}

function escapeFilter(value) {
  return value.replace(/[\\*()\0]/g, char =>
    "\\" + char.charCodeAt(0).toString(16).padStart(2, "0")
  );
}
