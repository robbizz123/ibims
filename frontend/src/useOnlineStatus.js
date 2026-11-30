// useOnlineStatus.js
// A "hook" that tells a page whether the device currently has a network connection.
// The browser fires an "online" event when the connection returns and an "offline"
// event when it drops; we listen for both and keep the answer in state.

import { useEffect, useState } from "react";

export default function useOnlineStatus() {
    // navigator.onLine is the browser's current answer: true or false.
    const [online, setOnline] = useState(navigator.onLine);

    useEffect(() => {
        const goOnline = () => setOnline(true);
        const goOffline = () => setOnline(false);

        window.addEventListener("online", goOnline);
        window.addEventListener("offline", goOffline);

        // Clean-up: stop listening when the page closes.
        return () => {
            window.removeEventListener("online", goOnline);
            window.removeEventListener("offline", goOffline);
        };
    }, []);

    return online;
}