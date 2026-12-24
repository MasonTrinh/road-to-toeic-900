// Exam finished with every answer right.
import { HEAT } from './heat.js';

export const examPerfect = {
  [HEAT.GRUMPY]: {
    'perfect-1-1': 'Đúng hết à? Tao kiểm tra lại hai lần rồi đấy.',
    'perfect-1-2': 'Không sai câu nào. Hôm nay tao chẳng có gì để nói.',
    'perfect-1-3': 'Đúng sạch. Thôi được, lần này tao im.',
  },
  [HEAT.SNAPPY]: {
    'perfect-2-1': 'Đúng hết! Thế này thì tao biết chửi vào đâu!',
    'perfect-2-2': 'Không sai câu nào? Mày tính cho tao thất nghiệp à!',
    'perfect-2-3': 'Đúng sạch bách! Làm tao mất cả hứng!',
  },
  [HEAT.SWEARING]: {
    'perfect-3-1': 'Vãi! Đúng hết! Tao đéo còn gì để chửi!',
    'perfect-3-2': 'Đéo sai câu nào! Hôm nay mày làm tao cứng họng luôn!',
    'perfect-3-3': 'Đúng sạch! Tức vãi, nhịn cả buổi mà đéo được chửi câu nào!',
  },
};
