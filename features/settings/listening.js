'use client';

import { useSyncExternalStore } from 'react';

// Cài đặt khi luyện nghe, lưu ở máy.
function storedSetting(key, choices, fallback) {
  const listeners = new Set();
  let current = null;

  function read() {
    if (current === null) {
      let stored = null;
      try { stored = window.localStorage.getItem(key); } catch { /* Đọc không được thì dùng mặc định. */ }
      current = choices.find((choice) => String(choice) === stored) ?? fallback;
    }
    return current;
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function set(value) {
    current = value;
    try { window.localStorage.setItem(key, String(value)); } catch { /* Vẫn giữ được trong lượt mở này. */ }
    listeners.forEach((listener) => listener());
  }

  return [set, () => useSyncExternalStore(subscribe, read, () => fallback)];
}

// Số giây chờ sau khi trả lời đúng rồi mới sang câu, 0 là tắt.
export const AUTO_NEXT_CHOICES = [0, 2, 3, 5];
export const [setAutoNext, useAutoNext] = storedSetting('toeic900:auto-next', AUTO_NEXT_CHOICES, 0);

// Phát hết một lượt thì tự phát lại.
export const [setAutoReplay, useAutoReplay] = storedSetting('toeic900:auto-replay', [true, false], true);
