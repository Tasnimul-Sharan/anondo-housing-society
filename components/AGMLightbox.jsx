import Lightbox from "yet-another-react-lightbox";
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails";
import Captions from "yet-another-react-lightbox/plugins/captions";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import Fullscreen from "yet-another-react-lightbox/plugins/fullscreen";
import Slideshow from "yet-another-react-lightbox/plugins/slideshow";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/thumbnails.css";
import "yet-another-react-lightbox/plugins/captions.css";

export default function AGMLightbox(props) {
  return (
    <Lightbox {...props}
      plugins={[Thumbnails, Captions, Zoom, Fullscreen, Slideshow]}
      captions={{ titleTextAlign: "center" }}
      thumbnails={{ position: "bottom", width: 100, height: 70 }}
    />
  );
}
