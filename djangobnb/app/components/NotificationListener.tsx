'use client';

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { getCachedAccessToken, getWebSocketHost } from "@/app/services/apiService";
import useToast from "@/app/hooks/useToast";

interface NotificationListenerProps {
    userId: string | null;
}

const NotificationListener: React.FC<NotificationListenerProps> = ({ userId }) => {
    const pathname = usePathname();
    const pathnameRef = useRef(pathname);
    const addToast = useToast((state) => state.addToast);

    useEffect(() => {
        pathnameRef.current = pathname;
    }, [pathname]);

    useEffect(() => {
        if (!userId) return;

        let socket: WebSocket | null = null;
        let active = true;
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let attempt = 0;

        const connectNotificationWS = async () => {
            try {
                const token = await getCachedAccessToken(attempt > 0);
                if (!token || !active) return;

                const wsUrl = `${getWebSocketHost()}/ws/notifications/?token=${encodeURIComponent(token)}`;
                socket = new WebSocket(wsUrl);

                socket.onopen = () => {
                    attempt = 0;
                };

                socket.onmessage = (event) => {
                    try {
                        const data = JSON.parse(event.data);

                        if (data.type === "chat_notification") {
                            const { conversation_id, body, name } = data;
                            const currentPath = pathnameRef.current;

                            if (
                                currentPath !== `/inbox/${conversation_id}/` &&
                                currentPath !== `/inbox/${conversation_id}`
                            ) {
                                addToast({
                                    variant: "info",
                                    title: `New message from ${name || "Member"}`,
                                    body,
                                    href: `/inbox/${conversation_id}/`,
                                }, 6000);
                            }
                        } else if (data.type === "booking_notification") {
                            const { property_title, guest_name, action } = data;
                            const isCancelled = action === "cancelled";

                            addToast({
                                variant: isCancelled ? "info" : "success",
                                title: isCancelled ? "Reservation cancelled" : "New booking received!",
                                body: isCancelled
                                    ? `${guest_name} cancelled a booking for "${property_title}".`
                                    : `${guest_name} just booked "${property_title}".`,
                                href: "/myproperties/",
                            }, 6500);
                        }
                    } catch {
                        // Ignore malformed notification payloads
                    }
                };

                socket.onclose = () => {
                    if (!active) return;
                    attempt += 1;
                    const delay = Math.min(30_000, 3_000 * Math.pow(1.5, attempt - 1));
                    reconnectTimer = setTimeout(connectNotificationWS, delay);
                };

                socket.onerror = () => {
                    // Handled cleanly by onclose reconnect backoff
                };
            } catch {
                // Ignore initial WS connection failure
            }
        };

        connectNotificationWS();

        return () => {
            active = false;
            if (reconnectTimer) clearTimeout(reconnectTimer);
            if (socket) {
                socket.onclose = null;
                socket.close();
            }
        };
    }, [userId, addToast]);

    return null;
};

export default NotificationListener;
