import type { webcrypto } from 'node:crypto';

type JsonWebKey = webcrypto.JsonWebKey;

/**
 * Fixed private keys of the soft authenticators, as JWK, so every run signs and parses the same bytes.
 * They secure nothing: they exist only in tests. RSA-1024 exists only to be refused.
 */
export const softKeys: Readonly<Record<'Ed25519' | 'P-256' | 'RSA-2048' | 'RSA-1024', JsonWebKey>> =
  {
    // biome-ignore lint/style/useNamingConvention: the name of the algorithm
    Ed25519: {
      kty: 'OKP',
      crv: 'Ed25519',
      x: '9ddw9EGDxi_vZtS9cYRUyCbb_DJH7y8vLuQ7FQuyCLo',
      d: '21eEzNWmXnBo4fmJkWyfNKLyWbk6cu4veaTmX50hBOU',
    },
    'P-256': {
      kty: 'EC',
      x: 'XQQHSX1sdYQRroRBPxwA2g6A3nDX77aIrbdIUroD9jo',
      y: 'oyq3nFgcXzOtPNuIgQQmqGBYTHFleO6iJdfeTkmaKlQ',
      crv: 'P-256',
      d: 'p7qsqnKb1MBdWhz2k1m4pM66xUkIdwM1KmSEc1erwAs',
    },
    'RSA-2048': {
      kty: 'RSA',
      n: '2GV7mZI-BHI-Fa94ufQ_vdTSQlRZswpO9N3TMDxPCq0zUlNgYID6wgRWqoESEDkbDWaFC34I7_q0Nm6jYZH_Q6w8YRRpLNrZwNKtlTzR72ad6QlC3fBduPVjHdD_2MFbkL3MkxaryM4UwtorSErbOGkF1YHvfU9Sguw0p7BRL-V7p8CnGt0BOQ98rTroNwsd__8a_0Vcc_i-ri-GPTFVFDA4ATrgBwfVQDed7N9i1Pk2HYfT44Wy58NjUeiV1d-wCeyJ4DiCV3cONuaB4K8F-zuvUeJr1tN7cbLcEn0-Plby2qChnDHqwgM8QsuECVev7MAbzhoyE0-r8SvQgolFTQ',
      e: 'AQAB',
      d: 'HJlM5ymXXf8Qis0l_MLK_yD2qM19DVckwuKOMVHHIHduJkiJSY0XluH754zSAP2LFbpMMGNNIGosZwU4PSzjujiJF6DFmv1RdKpjRoCYk4sm_iVl25m-Hoj6Zcu5WcGJgxeScd4NK1IRFwS-Xk-GVBjigdUqUY__gk4Kp3Ql8Vj56WrmhuIYv2wtp8AGGA5AmdKo_pLe_4dMv18pOZDFAXtzroziABz3-bCICbkW4DFuODn9H5WvkzN5lqsF_BsUYzPp6OY1cGxY0J6dA4q3QsTyrzJQy8gNnPxfIsGPzCw6nkL936Zr2mkq93WW1omuEiBXzCMSFxTZdhnssJ_eAQ',
      p: '858cOsNL3eR_ahnMB4uEykfuphW1c_cwoGnuTGQ0vGlOCbskh60N9glJPw8Ws4BjILupF0o64E79FtMRXGtEEhINaDgr8l6BIFEJvQ35xafg7sRJFy3Nfu7cb_saMpAtQR4Q3xQk-_Gy4zUflWFHqrv6mCWGyLNQHQbJhznvdlM',
      q: '42Q-b0jPQd3gFIJRx13_SvfPbXeOZ1Akce524hocKmnslvafUGaeC_Gip4xpI90rGJCaUordSnPMOejzYeAsJ3ol_sFsxOZOkAltE0MIAYDdlgbUmhN7Jami1Ro0JwSqH8V1tOWPHXMAvZs2Opf37Gh2t_Cb-fEiEHvICUl9od8',
      dp: 'CmmFell4d55Zd75sgvIKld6nK4AIBlHNST3dynQJ8PeLN01BTW8vBpH1CHXroXZeRjrfCjjI9WdK19vjhRCskx0kZ4znC-_QEwKDqQnc3_7B1VKcURpLCx7IWxzfTMPuuza-v9oLjp0Q6TcPB4Jl3r00A6au8QsA5Iyytk3alzM',
      dq: 'dYOf1IkvOx38KP00YDEOt2KcGzl3KaM8Qnj3jV_rAGxfbaEksjtmIEwPQEGLMJKjK_3HEzNaq5huidr-tK1ShFBXBHJX0OYo4b1NVnAE2ioL2fXLt5irwsoJMdJp82Qwu1yjuQoNzS1ay6JEA0H4SX-vIt5A7YmVjik6Nrp5J8c',
      qi: 'jyZy274uXgzQ1TkCAajDRbjxHXyMuFcrRO1AfDLVANW4REOecVs9G1WdKO22XR_mCI7IWcGvtsDq5BWdh8MqpFKC8IEJNDw9CgeiJS9fVvEiHjAO_ju5-YkKk02qsBJpniLL5PPZufWfbmXvDTRfXbS3RJRwQhH5VSokIFZ6fZQ',
    },
    'RSA-1024': {
      kty: 'RSA',
      n: '4y32CKPYFmFmICEkiSQdu9Q_jqDkQLa0GYdLlj_d0hLksQya2aOs4NPUEXcinZkK0S2p2TkSnBKANOz7b5CO6KtvlQKjNBCJsZcN63rG3TtpjoHtRAexqH8rqncUMoPCocsivzi9gHfKzgCXnLNByc6Nso_RjEMsAjYzMuSzdDk',
      e: 'AQAB',
      d: 'Z8udCK-LUBZqKa3a2onUx_eenlTmVKblPHCzWU-O0qdtM3NV4LBGkWZXEy_Ccgz1g0MAwk2wMfzF9Oh9rKh4kfsx3K6xRyIvKzlGO88Rgcc4AETEkv51Y3sj2E6e2ypLpKBQA0L71NVNMdukCz-lCFHq9IpjPA0CugU4IelpEu0',
      p: '9a5Ra1UuaJtrtPrcM1ToQ41nA2JaiW7S2fQz4jmfl7R1yN3QYLfJrOdEtHSgyFx_VIAvngs8YI7ffX38kBxf3w',
      q: '7Li0-rYHeRxVqW35pWTM6EAWC-2nN3NAVu8WU4rMtRd92ralYJnc2HceJZ8kV7ZYcnvqtS1bOniewC3LWn1O5w',
      dp: '9NKNWEQ-Rwf6QRNrs8t82TRj3z93sVS60W9E9L8vhmHSriQ8ruT3GFIuaRV_06o5SN-kk_3mYOJ_W_LcaE-eSQ',
      dq: '2IT5xHfKzhQEpjxZI9bXNXeosrBlSmq4Zsu4-CD0rI8YJnz5NyqEvdn2USMG8tNugwik3aLm1syNJ-q7HcGP8Q',
      qi: 'wsFhzwQtg9lzI_48BNU7rWn9-UmXQwS04bHn3K8rNzKK1ETlw0723QrQqSYJYfBvy60SHW0BA7FGpw0iUgUzEg',
    },
  };

/**
 * One P-256 packed self attestation frozen as bytes: node:crypto signs with a random nonce, so its
 * signatures differ on every run. This one is the signature of the P-256 soft authenticator over the
 * authenticator data of credential id 32 bytes of 7 and the options of the malformed-input test.
 */
export const frozenP256Packed = {
  credentialId: new Uint8Array(32).fill(7),
  signature: new Uint8Array(
    Buffer.from(
      '30450220206aacc5c635d28871c903c71e60ca17dc12ffdf77482b6425f9771875f208ed022100ed0f758d5e7431f9dbd7955e700605068660bbfe63a3b271cca6bbd88fff8654',
      'hex',
    ),
  ),
};
