import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import { fetchNotifications, pushNotification } from '../store/notificationSlice';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const dispatch = useDispatch();
  const { user, token } = useSelector((state) => state.auth);
  const { showToast } = useToast();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user || !token) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return undefined;
    }

    dispatch(fetchNotifications());

    const socketUrl = import.meta.env.VITE_SOCKET_URL || '/';
    const client = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    client.on('connect', () => {
      client.emit('join', user._id);
    });

    client.on('notification:new', (notification) => {
      dispatch(pushNotification(notification));
      showToast(notification.title || notification.message, 'info');
    });

    setSocket(client);

    return () => {
      client.disconnect();
    };
  }, [user?._id, token, dispatch, showToast]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
};

export const useSocket = () => useContext(SocketContext);
