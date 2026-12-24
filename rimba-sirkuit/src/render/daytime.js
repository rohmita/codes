// Dipakai logika sensor dan langit. time: 0 = tengah malam, 0.25 = terbit, 0.75 = terbenam.
export const isDaytime = (t) => t >= 0.25 && t < 0.75;
