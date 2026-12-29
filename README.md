# dsh-ceph-rados-crushmap-doctor

Zero-token Ceph RADOS & CRUSH map durability auditor: flags unsafe pool size<=2 or min_size=1, OSD-level CRUSH failure domains, disabled cephx/msgr2 or insecure global_id reclaim, mon_allow_pool_delete=true or extreme full ratios, and disabled scrubbing or stuck noscrub/noout flags.

Built for **DeepSeek Harness (`dsh`)**: zero npm dependencies, zero LLM tokens, owner-only API routes.

## Agent tools

- `ceph_rados_crushmap_doctor_scan`: Scan ceph.conf, CRUSH rules, and Ceph ops scripts for min_size=1, OSD failure domains, disabled cephx/msgr2, mon_allow_pool_delete/full ratios, and disabled scrubbing.
- `ceph_rados_crushmap_doctor_generate_config`: Generate hardened ceph.conf & CRUSH rule from 'clusterName=ceph publicNetwork=10.10.0.0/24 clusterNetwork=10.20.0.0/24 poolSize=3 minSize=2 failureDomain=host'.

## Develop

```bash
npm run check
```

## License

MIT
