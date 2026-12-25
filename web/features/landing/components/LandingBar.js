import { useDesign } from '@/features/appearance/DesignProvider';
import { WHITEBOARD } from '@/features/appearance/designs';
import { TileLinks } from '@/features/navigation/TileLinks';
import chickHello from '@/public/brand/chick-hello.webp';
import chickenMark from '@/public/brand/chicken-mark.webp';
import { Button } from '@/shared/ui/atoms/Button';
import { useDrawnPicture } from '@/shared/lib/pictureStyle';

/**
 * The bar of the landing page in the designs made of tiles: the logo, the main links and the way in.
 * @returns {JSX.Element} The bar.
 */
export function LandingBar() {
  const logo = useDrawnPicture(useDesign() === WHITEBOARD ? chickHello : chickenMark);
  return (
    <header className="tile-bar">
      <a href="#top" className="tile-logo">
        <img src={logo.src} width="40" height="40" alt="" />
        <span>TOEIC 900</span> {/* // clean-code-ok: product name */}
      </a>
      <TileLinks currentPath="/" />
      <Button variant="primary" href="/lessons" className="tile-bar-start">
        Start learning
      </Button>
    </header>
  );
}
