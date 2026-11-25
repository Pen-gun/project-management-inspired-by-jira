import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { signInFormSchema, signUpFormSchema, onBoardingFormSchema } from '@/features/auth/schemas'
import { prisma } from '@/lib/prismaHelper'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { AUTH_COOKIE_NAME } from '../constant'
import { sessionMiddleware} from '@/lib/session-middelware'
import { hashPassword, verifyAgainstDummy, verifyPassword } from '@/lib/password'
import { createRateLimiter, getClientIp, tooManyRequests } from '@/lib/rate-limit'

const FIFTEEN_MINUTES = 15 * 60 * 1000
// Failed logins per account: stops targeted password guessing regardless of source IP.
const loginFailuresByEmail = createRateLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES })
// All login attempts per IP: slows credential stuffing across many accounts.
const loginAttemptsByIp = createRateLimiter({ limit: 30, windowMs: FIFTEEN_MINUTES })
// Sign-ups per IP: limits automated account creation.
const registrationsByIp = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 })


const app = new Hono()
    .post("/login",
        zValidator("json", signInFormSchema),
        async (c) => {
            const { email, password } = c.req.valid("json");
            const ip = getClientIp(c);
            const emailKey = email.trim().toLowerCase();

            const retryAfter = Math.max(
                loginAttemptsByIp.retryAfter(ip),
                loginFailuresByEmail.retryAfter(emailKey),
            );
            if (retryAfter > 0) {
                return tooManyRequests(c, retryAfter);
            }
            loginAttemptsByIp.hit(ip);

            const user = await prisma.user.findUnique({
                where: { email },
            });
            if (!user) {
                // Spend the same time as a real check so response timing doesn't reveal which emails exist.
                await verifyAgainstDummy(password);
                loginFailuresByEmail.hit(emailKey);
                console.log("Login failed: User not found for email:", email);
                return c.json({ error: "Invalid email or password" }, 401);
            }
            const { ok, needsRehash } = await verifyPassword(password, user.password);
            if (!ok) {
                loginFailuresByEmail.hit(emailKey);
                console.log("Login failed: Incorrect password for email:", email);
                return c.json({ error: "Invalid email or password" }, 401);
            }
            loginFailuresByEmail.reset(emailKey);
            if (needsRehash) {
                // Upgrades legacy plaintext (or outdated-parameter) passwords on successful login.
                await prisma.user.update({
                    where: { id: user.id },
                    data: { password: await hashPassword(password) },
                });
            }
            console.log("Received login request with email:", email);
            const Token = await prisma.session.create({
                data: {
                    userId: user.id,
                    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Session expires in 7 days
                }
            });
            setCookie(c, AUTH_COOKIE_NAME, Token.id, {
                path: "/",
                httpOnly: true,
                secure: true, 
                sameSite: "Lax",
                maxAge: 7 * 24 * 60 * 60, 
            });

            const { password: _password, ...safeUser } = user;
            return c.json(safeUser, 200);

        })
    .post("/register",
        zValidator("json", signUpFormSchema),
        async (c) => {
            const { email, password } = c.req.valid("json");
            const ip = getClientIp(c);
            const retryAfter = registrationsByIp.retryAfter(ip);
            if (retryAfter > 0) {
                return tooManyRequests(c, retryAfter);
            }
            registrationsByIp.hit(ip);
            try {
                const user = await prisma.user.create({
                    data: {
                        email,
                        password: await hashPassword(password),
                        onBoardingCompleted: false,
                    }
                });
                const Token = await prisma.session.create({
                    data: {
                        userId: user.id,
                        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Session expires in 7 days
                    }
                });
                setCookie(c, AUTH_COOKIE_NAME, Token.id, {
                    path: "/",
                    httpOnly: true,
                    secure: true, // Set to true in production with HTTPS
                    sameSite: "Lax",
                    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
                });

                const { password: _password, ...safeUser } = user;
                console.log("Received registration request with email:", email);
                return c.json(safeUser, 201);
            } catch (error) {
                console.error("Registration error:", error);
                return c.json({ error: "Failed to register user" }, 500);
            }
        }
    )
    .post("/onboarding", sessionMiddleware,
        zValidator("json", onBoardingFormSchema),
        async (c) => {
            const { fullName, age, bio } = c.req.valid("json");
            const user = c.get("user");
            try {
                const updatedUser = await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        fullName,
                        age,
                        bio,
                        onBoardingCompleted: true,
                    },
                });
                const { password, ...safeUser } = updatedUser;
                return c.json(safeUser, 200);
            } catch (error) {
                console.error("Onboarding error:", error);

                return c.json(
                    { error: "Failed to update onboarding profile" },
                    500
                );
            }
        }
    )
    .post("/logout",sessionMiddleware, async (c) => {
        const sessionId = getCookie(c, AUTH_COOKIE_NAME);
        if (sessionId) {
            await prisma.session.delete({
                where: { id: sessionId },
            });
        }
        deleteCookie(c, AUTH_COOKIE_NAME, {
            path: "/",
        });
        return c.json({ message: "Logged out successfully" }, 200);
    })
    .get("/me", sessionMiddleware, async (c) => {
        const user = c.get("user");
        if (!user) {
            return c.json({ error: "Unauthorized" }, 401);
        }
        return c.json(user, 200);
    });

export default app;