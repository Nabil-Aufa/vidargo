# Testnet rehearsal

Output of `pnpm rehearse` on 2026-12-28 (WIB). Every line is a real testnet transaction made
by throwaway accounts. The contract is the same Wasm as the product, with XLM as the token
and seconds instead of days.

Contract: https://stellar.expert/explorer/testnet/contract/CAILEDD4GDPNJQY6AQ6TK5FQLZMQT7UIDL3RRRGH6YGYETHBLFGVLPXT


## Brand reports late, creator accepts

- offer: [`8083a52a…`](https://stellar.expert/explorer/testnet/tx/8083a52a3979c18ded1878bfbad8c862db17655c819e9b38635fab37dacca7ab)
- fund: [`d648287f…`](https://stellar.expert/explorer/testnet/tx/d648287f0940491c232c9051ec91995a126f9da399f2c56e84381cf7484569bd)
- start: [`3dfad423…`](https://stellar.expert/explorer/testnet/tx/3dfad423dce4242d34ac3c0158a853476d6dbd69bf6905649285c68c5ee408a2)
- withdraw: [`347b4508…`](https://stellar.expert/explorer/testnet/tx/347b4508d51113d77bb53f79cdd9cceacc43319d4552ab7c14966e1ffcd01d00)
- report down: [`fa4f9870…`](https://stellar.expert/explorer/testnet/tx/fa4f98705124841f2a0ee69ab24d163da607e21e5cc20a92a41db8524d1d9c05)
- settle: [`3ad3a5b3…`](https://stellar.expert/explorer/testnet/tx/3ad3a5b3f54a4b00eeb24f160d7a47131b4d3629572cecc1c4dab31d030a3f43)
- split  107.5 to the creator before the 1% cut, 42.5 to the brand

## Brand reports falsely, mediator restarts the meter

- offer: [`b3514672…`](https://stellar.expert/explorer/testnet/tx/b3514672fdce14780389dfc11cb89eacb2e449b86c259b0e09b23cc054b4c3a7)
- fund: [`4ee72ea9…`](https://stellar.expert/explorer/testnet/tx/4ee72ea92f8b1197eadde1170e026ae69a8bf376db9bfa7bcf9d9704bac3a321)
- start: [`7e5f8198…`](https://stellar.expert/explorer/testnet/tx/7e5f81980c3965a2229b531384146a8834ffedf6625ea7e47d18fabd1b80ab9c)
- report down: [`c15d2990…`](https://stellar.expert/explorer/testnet/tx/c15d299010d4962d8807399a26e192ed32a8b833bbfc2ccf7fd98201ac76756e)
- contest: [`7d7f0df0…`](https://stellar.expert/explorer/testnet/tx/7d7f0df0eb908b97a8b68b0c022cdebb5a8ec5caf51288745e9aeef281a8177d)
- resolve: [`d387c43b…`](https://stellar.expert/explorer/testnet/tx/d387c43b7bbede3f6f0069ed83e68c8e6ab29b48d3667e95ac1410b185cd0b95)
- report down again: [`21fbbcbf…`](https://stellar.expert/explorer/testnet/tx/21fbbcbfa138fabdced2b12f910085cc851af36172d7db609fe78f31f0de4ad7)
- settle: [`cf4d7476…`](https://stellar.expert/explorer/testnet/tx/cf4d747636b0570e1d43eceb3aed3d1d5de655852ff8e070fbf2771e4706be0d)
- split  107.5 to the creator before the 1% cut, 42.5 to the brand

## YouTube removed the video, a proof stops the meter

- offer: [`79b73251…`](https://stellar.expert/explorer/testnet/tx/79b732518271e85f4b246c540b128f427fcc4f21d605b7a429182e144c2d45f7)
- fund: [`857b3003…`](https://stellar.expert/explorer/testnet/tx/857b300374dbb66756e2090484d6135ae85cdc1a50ca6e3ac48a7d926d01f0b5)
- start: [`310b5072…`](https://stellar.expert/explorer/testnet/tx/310b50721cce789389222ba4d7760d2f9ccde891b2500e4cbbd1a1b3383636a8)
- prove-gone: [`2e4c36e0…`](https://stellar.expert/explorer/testnet/tx/2e4c36e02e0c5e75297066962350d5e75200596ba0af78c04a15ebc3994d9e1f)
- settle: [`3f634f96…`](https://stellar.expert/explorer/testnet/tx/3f634f96ee1e5d573f4c5d8558eb34b5e3509fd1a941ba7d530c831e37ba58a5)
- split  100 to the creator before the 1% cut, 50 to the brand

## Brand reports down, a proof shows it is up

- offer: [`3036a0a0…`](https://stellar.expert/explorer/testnet/tx/3036a0a005e16ecc28c7391fde44b4af686cf00fd10bc2f275708c7be98b7022)
- fund: [`55785bdb…`](https://stellar.expert/explorer/testnet/tx/55785bdb3a84e8f652bcc944276c15736a482d8c9261afb65eab21d0954c1d69)
- start: [`d23838ad…`](https://stellar.expert/explorer/testnet/tx/d23838ad7d3790af9278cefb7033e717716d3fb6dd460032c25634efbd4873ab)
- report down: [`77815557…`](https://stellar.expert/explorer/testnet/tx/778155576070c358d0de35a72d49a2c336085df1d7ecaed88aaa041594df252f)
- prove-live: [`febbd5e4…`](https://stellar.expert/explorer/testnet/tx/febbd5e41dbe192ffa55efb8266a0fe887e9dd615f4402ef33f27ced30d6f997)
- the meter is running again

## pnpm -s rehearse  3.42s user 0.46s system 3% cpu 1:46.19 total

