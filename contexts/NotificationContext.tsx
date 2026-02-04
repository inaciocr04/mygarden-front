"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import Notification from "../components/Notification";

interface NotificationData {
  type: "success" | "error" | "info" | "warning";
  message: string;
  id: number;
}

interface NotificationContextType {
  showNotification: (
    type: "success" | "error" | "info" | "warning",
    message: string,
    persist?: boolean
  ) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);

  // Vérifier sessionStorage au montage pour afficher les notifications persistées
  useEffect(() => {
    if (typeof window !== "undefined") {
      const storedNotification = sessionStorage.getItem("pendingNotification");
      if (storedNotification) {
        try {
          const { type, message } = JSON.parse(storedNotification);
          sessionStorage.removeItem("pendingNotification");
          // Utiliser setTimeout pour éviter l'avertissement du linter
          setTimeout(() => {
            const id = Date.now();
            setNotifications((prev) => [...prev, { type, message, id }]);
          }, 0);
        } catch (error) {
          console.error("Error parsing stored notification:", error);
          sessionStorage.removeItem("pendingNotification");
        }
      }
    }
  }, []);

  const showNotification = (
    type: "success" | "error" | "info" | "warning",
    message: string,
    persist: boolean = false
  ) => {
    if (persist && typeof window !== "undefined") {
      // Stocker dans sessionStorage pour affichage après reload
      sessionStorage.setItem(
        "pendingNotification",
        JSON.stringify({ type, message })
      );
    } else {
      // Afficher immédiatement
      const id = Date.now();
      setNotifications((prev) => [...prev, { type, message, id }]);
    }
  };

  const removeNotification = (id: number) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== id));
  };

  return (
    <NotificationContext.Provider value={{ showNotification }}>
      {children}
      <div className="fixed top-20 right-4 z-50 space-y-2">
        {notifications.map((notif) => (
          <Notification
            key={notif.id}
            type={notif.type}
            message={notif.message}
            onClose={() => removeNotification(notif.id)}
            duration={3000}
          />
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error(
      "useNotification must be used within a NotificationProvider"
    );
  }
  return context;
}
