/** Prints the constructor config for stellar-cli. Usage: <usdc contract> <treasury>. */
import { contractConfig } from '../contract/config.ts';

const [token, treasury] = process.argv.slice(2);
if (!token || !treasury) throw new Error('Usage: contract-config <usdc contract> <treasury>');

// stellar-cli reads byte values as hex. Buffers turn themselves into
// { type, data } before a replacer sees them, so match that shape.
console.log(
  JSON.stringify(contractConfig(token, treasury), (_key, value) =>
    value?.type === 'Buffer' ? Buffer.from(value.data).toString('hex') : value,
  ),
);
