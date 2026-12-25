import { Card } from '@/shared/ui/atoms/Card';
import { Skeleton } from '@/shared/ui/atoms/Skeleton';
import { LoadingBlock } from '@/shared/ui/molecules/LoadingBlock';
import { PAGE_SIZE } from './ExamPicker';

// Heights in px of what each piece stands for, measured on the real picker at 390, 800 and 1280 px. The toolbar's is in
// web/styles/exam-catalog.css, because it wraps on a phone.
const COUNT = { width: 64, height: 20 };
const TITLE = { width: '60%', height: 27 }; // with the year's badge
const LINE_HEIGHT = 20;
const LAST_LINE = { height: LINE_HEIGHT, style: { marginBottom: 10 } };
const BUTTON_HEIGHT = 32;
const PAGINATION_HEIGHT = 52;

/**
 * The list of tests while it loads, in the picker's own layout, so nothing moves when the tests arrive.
 * @returns {JSX.Element} The skeleton.
 */
export function ExamPickerSkeleton() {
  return (
    <LoadingBlock label="Getting the tests">
      <div className="exam-picker">
        <div className="exam-catalog-toolbar exam-catalog-toolbar-skeleton">
          <Skeleton height="100%" />
        </div>
        <Skeleton {...COUNT} />
        <div className="exam-catalog-grid">
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <Card key={index} className="exam-catalog-card">
              <Skeleton {...TITLE} />
              <Skeleton height={LINE_HEIGHT} />
              <Skeleton {...LAST_LINE} />
              <Skeleton height={BUTTON_HEIGHT} />
            </Card>
          ))}
        </div>
        <Skeleton height={PAGINATION_HEIGHT} />
      </div>
    </LoadingBlock>
  );
}
