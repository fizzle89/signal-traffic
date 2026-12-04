module.exports = [
 {name:"nginx classic", text:"ssl_protocols TLSv1.2 TLSv1.3;\nssl_ciphers ECDHE-RSA-AES128-GCM-SHA256;\nssl_ecdh_curve secp384r1;", expect:{ids:["rsa","ecdh","curve"], pqc:0, notes:1}},
 {name:"already hybrid", text:"groups X25519MLKEM768:X25519\nsig ML-DSA-65", expect:{ids:["pqc","ecdh"], noVulnOnHybridLine:true, pqc:2}},
 {name:"ssh keys", text:"HostKey ssh-rsa\nHostKey ssh-ed25519\nHostKey ecdsa-sha2-nistp256\nKexAlgorithms diffie-hellman-group14-sha256", expect:{ids:["rsa","eddsa","ecdsa","dh"]}},
 {name:"legacy only", text:"cipher 3DES\nhash MD5", expect:{ids:["legacy"], vuln:0}},
 {name:"prestandard", text:"using kyber768 and dilithium3", expect:{ids:["prestd"], vuln:0}},
 {name:"clean", text:"AES-256-GCM\nSHA-256", expect:{ids:[], total:0}},
 {name:"old openssl", text:"OpenSSL 1.1.1k  25 Mar 2021", expect:{ids:["lib"]}},
];
