# Testnet deployments

| What | Value |
|---|---|
| Licence contract | [`CB3NIGFAUMMJZGCQTLUA55JYP4O4M2O5NVSB3SCQGBXRLH6OVSF6SZZ3`](https://stellar.expert/explorer/testnet/contract/CB3NIGFAUMMJZGCQTLUA55JYP4O4M2O5NVSB3SCQGBXRLH6OVSF6SZZ3) |
| Wasm hash | `7a1392db54b574c3e24cc16ea58bd3226510593dac58b9442e47641c20942fe3` |
| Deploy transaction | [`d8572c4e…`](https://stellar.expert/explorer/testnet/tx/d8572c4e536cc3885618e0eadc58fdad9dca013cc44b93676a52bc6cda2af61d) |
| USDC (Circle testnet) | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` |
| Reclaim attestor | `0x244897572368eadf65bfbc5aec98d8e5443a9072` |

## First USDC licences

Made on 2026-12-28 with Circle's testnet USDC and separate creator and brand accounts.

**Licence 1**: 3 USDC fee, 3 USDC deposit, terms in seconds. The brand was 30 seconds late, so 0.3 USDC of the deposit went to the creator and 2.7 went back.

- offer: [`69e1b181…`](https://stellar.expert/explorer/testnet/tx/69e1b1814776b061833f8b93aafb3db8fc41a6d11b4066753c4aa0767cdc4280)
- fund: [`65e4f025…`](https://stellar.expert/explorer/testnet/tx/65e4f025dda35cdf7dee89e10b649c46cc22b06c9beb0f74a7da740fcf4fc4b5)
- start: [`3830709e…`](https://stellar.expert/explorer/testnet/tx/3830709ea9ccfae6befd2636aff7879ac320d75ad6990e211eab34e7432cdb07)
- withdraw: [`413989aa…`](https://stellar.expert/explorer/testnet/tx/413989aadd925b9f161f040fffdbc7f618cfd71a5fdaf8a1696b4a808ea04aca)
- report down: [`268249a9…`](https://stellar.expert/explorer/testnet/tx/268249a924016966500dc0af73f075914e30d0e5830f4c69927eb09a01af1777)
- settle: [`7ab83325…`](https://stellar.expert/explorer/testnet/tx/7ab833255d7ec29bc608cd6bf7bd7c7ead88a838213d59557b8de907579d1e6a)

**Licence 2**: 4 USDC fee, 8 USDC deposit, one day, then 0.5 USDC a day. It is left running to show a live meter.

- offer: [`2642c7a5…`](https://stellar.expert/explorer/testnet/tx/2642c7a515f2bc28dc2d1afe25223b30c3c9f162f770d1122868ccf98d6f857b)
- fund: [`d5f0ce5a…`](https://stellar.expert/explorer/testnet/tx/d5f0ce5acb2750fad470ed4f8eed28ac8d535ab77ba40d3538a56dd22a39be39)
- start: [`6ebc1e34…`](https://stellar.expert/explorer/testnet/tx/6ebc1e348c2f9722fb1bbb916f3e77d25a4a19030c505c43f4ef03a14dc87444)

**Licence 3**: 0.5 USDC fee, 0.5 USDC deposit. The brand reported the video down while it was still up. A YouTube proof made on Vercel restarted the meter, and the deposit ran out.

- offer: [`236148f0…`](https://stellar.expert/explorer/testnet/tx/236148f0ecb9ca7a6319875492ea9e269650b3139705cba629a280e58a763d38)
- fund: [`db283e69…`](https://stellar.expert/explorer/testnet/tx/db283e69aa9fd23081bb041535f726226de784dcc42dd767db09720755d19c08)
- start: [`e6a37253…`](https://stellar.expert/explorer/testnet/tx/e6a37253ba449e5ed46b42ca40b0284ef6f83519c708a97941777866b702213d)
- report down (false): [`24bfd163…`](https://stellar.expert/explorer/testnet/tx/24bfd1631f1568a2d4d203354649b8b5f1ca81edab2885d56b9e0cc4370099da)
- prove-live, made by the live site: [`c9eb684f…`](https://stellar.expert/explorer/testnet/tx/c9eb684f8400d5411df59d614298aa5f62fabfb8c82bc95c87ae92b1712f8278)
- settle, made by the live site: [`e70a8b76…`](https://stellar.expert/explorer/testnet/tx/e70a8b76d9ff971b757078480275d242cd9610e59aca721c7f0132299b42361f)
