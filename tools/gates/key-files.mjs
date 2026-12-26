// Private key files. The secret scans cannot read every one, so the name alone is enough.
export const keyTypes = ['pfx', 'p12', 'pk12', 'pkcs12', 'p8', 'pem', 'key', 'ppk', 'pvk', 'jks', 'keystore'];
export const keyNames = ['id_rsa', 'id_dsa', 'id_ecdsa', 'id_ed25519'];

export function isKeyFile(path) {
  const name = path.split('/').at(-1).toLowerCase();
  return keyNames.includes(name) || keyTypes.some((type) => name.endsWith(`.${type}`));
}
