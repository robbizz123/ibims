import { createContext, useContext, useEffect, useState } from "react";
import api, { setSessionExpiredHandler } from "./api";

const AuthContext = createContext(null);

const IDLE_LIMIT_MS = 5 * 60 * 1000;

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expired, setExpired] = useState(false);

    useEffect(() => {
        setSessionExpiredHandler(() => {
            setUser(null);
            setExpired(true);
        });

        api
            .get("/api/auth/me")
            .then((res) => setUser(res.data))
            .catch(() => setUser(null))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!user) return;

        let timer;
        const resetTimer = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                api.post("/api/auth/logout").catch(() => {});
                setUser(null);
                setExpired(true);
            }, IDLE_LIMIT_MS);
        };

        const events = ["mousemove", "keydown", "click", "scroll"];
        events.forEach((name) => window.addEventListener(name, resetTimer));
        resetTimer();

        return () => {
            clearTimeout(timer);
            events.forEach((name) => window.removeEventListener(name, resetTimer));
        };
    }, [user]);

    const login = async (email, password) => {
        const res = await api.post("/api/auth/login", { email, password });
        setUser(res.data);
        setExpired(false);
        return res.data;
    };

    const logout = async () => {
        try {
            await api.post("/api/auth/logout");
        } catch (e) {
            // ignore: the local logout below still happens
        }
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, expired, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}