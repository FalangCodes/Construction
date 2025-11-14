"use client";

import { useIdleTimer } from 'react-idle-timer';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';

// This component will wrap your authenticated pages
export default function SessionTimeout({ children }) {
  const router = useRouter();
  const [isPrompted, setIsPrompted] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // --- 1. DEFINE HANDLER FUNCTIONS ---
  const onIdle = () => {
    // This is called when the prompt timer runs out.
    console.log('User has been idle for too long, logging out.');
    router.push('/api/logout');
  };

  const onActive = () => {
    // This is called when the user becomes active again.
    setIsPrompted(false);
  };

  const onPrompt = () => {
    // This is called after the main timeout (14 minutes).
    console.log('User is idle, showing prompt.');
    setIsPrompted(true);
  };

  // --- 2. CONFIGURE THE IDLE TIMER ---
  const { getRemainingTime, activate } = useIdleTimer({
    onIdle,
    onActive,
    onPrompt,
    timeout: 1000 * 60 * 14,
    promptBeforeIdle: 1000 * 60, 
    throttle: 500, 
  });

  useEffect(() => {
    let interval;
    if (isPrompted) {
      interval = setInterval(() => {
        const remaining = Math.ceil(getRemainingTime() / 1000);
        setCountdown(remaining);
      }, 1000);
    }

    return () => {
      clearInterval(interval);
    };
  }, [isPrompted, getRemainingTime]);

  const handleStayLoggedIn = () => {
    // Manually activate the session and close the modal
    activate();
    setIsPrompted(false);
  };

  return (
    <>
      {children}
            {isPrompted && (
        <div className="idle-modal-backdrop">
          <div className="idle-modal-content">
            <h3>Are you still there?</h3>
            <p>You will be logged out due to inactivity in...</p>
            <div className="idle-modal-countdown">{countdown} seconds</div>
            <button onClick={handleStayLoggedIn} className="idle-modal-button">
              Keep me logged in
            </button>
          </div>
        </div>
      )}
    </>
  );
}