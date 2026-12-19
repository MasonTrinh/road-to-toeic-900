import { notFound } from 'next/navigation';

// Any address that matches no page ends here, so the site's own not-found page (with the menu and the
// learner's language) is shown instead of Next's bare 404.
export default function Missing() {
  notFound();
}
