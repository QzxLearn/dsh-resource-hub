// Stable loader entry; kept as a tiny bridge so DSH can hot-replace the host
// implementation by importing a fresh module URL (host-v033.js + core-v033.js).
export { apply, inject } from './host-v033.js';
