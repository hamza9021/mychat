const cookiesOptions = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  maxAge: 1000 * 60 * 60 * 24 * 7,
};

export { cookiesOptions };
