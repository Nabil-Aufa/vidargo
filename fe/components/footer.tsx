import { CONTRACT_ID, NETWORK } from 'be/contract/deployment';

export function Footer() {
  return (
    <footer className="wrap foot">
      <p>Runs on Stellar testnet. Test money only, not audited.</p>
      <a href={`${NETWORK.explorer}/contract/${CONTRACT_ID}`}>See the contract</a>
      <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>
      <a href="https://policies.google.com/privacy">Google Privacy Policy</a>
    </footer>
  );
}
