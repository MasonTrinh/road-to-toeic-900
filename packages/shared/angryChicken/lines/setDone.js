// Every question of an exercise or listening set is done.
import { HEAT } from './heat.js';

export const setDone = {
  [HEAT.GRUMPY]: {
    'done-1-1': 'Xong một bộ rồi đấy. Làm tiếp bộ sau đi, ngồi cười gì.',
    'done-1-2': 'Hết bộ này rồi. Cũng tạm.',
    'done-1-3': 'Xong rồi à? Tao tưởng mày bỏ giữa chừng cơ.',
    'done-1-4': 'Được một bộ. Còn nhiều lắm, đi tiếp.',
    'trend-done-1-1': 'Xong một bộ. Dự án 900 chưa thành dự án ma, tạm tin.',
  },
  [HEAT.SNAPPY]: {
    'done-2-1': 'Xong rồi thì sang bộ sau! Ai cho nghỉ mà nghỉ?',
    'done-2-2': 'Có một bộ thôi mà thở như chạy giặc thế!',
    'done-2-3': 'Xong! Đừng có ngồi ngắm, làm tiếp đi!',
    'done-2-4': 'Ờ, làm hết thật kìa. Bộ sau đâu?',
    'trend-done-2-1': 'Xong! Nhiệm vụ hệ thống tiếp theo: bộ sau!',
  },
  [HEAT.SWEARING]: {
    'done-3-1': 'Xong một bộ mà đã đéo muốn học nữa à? Bộ sau, ngay!',
    'done-3-2': 'Vãi, làm hết thật à? Đừng dừng, bộ nữa!',
    'done-3-3': 'Xong rồi! Tao gào khản cổ mới được một bộ đấy!',
    'done-3-4': 'Hết bộ này rồi, đéo có hoa đâu mà chờ! Đi tiếp!',
    'trend-done-3-1': 'Xong có một bộ đã đòi farm aura! Đéo, làm bộ nữa đi!',
  },
};
