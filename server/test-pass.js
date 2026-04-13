import bcrypt from 'bcryptjs';
const hash = '$2a$12$LQv3c1yqBo9SkvXS7QTJPOlSeT1c6IsXiO2bOqPxPwRpS4j3LXQCS';
Promise.all(['admin123', 'admin', 'password', '123456', '12345678'].map(p => bcrypt.compare(p, hash).then(r => [p, r]))).then(console.log);
