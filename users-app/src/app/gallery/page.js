import Navbar from "../../components/components/navbar/Navbar";
import './Gallery.css';

export default function Gallery() {
  return (
    <div className="gallery-container">
      <Navbar />
      <div className="gallery">
        <img src="/images/construction_site_1.jpg" alt="Construction Site 1" />
        <img src="/images/construction_site_2.jpg" alt="Construction Site 2" />
        <img src="/images/construction_site_3.jpg" alt="Construction Site 3" />
        <img src="/images/construction_site_4.jpg" alt="Construction Site 4" />
        <img src="/images/construction_site_5.jpg" alt="Construction Site 5" />
        <img src="/images/construction_site_6.jpg" alt="Construction Site 6" />
        <img src="/images/construction_site_7.jpg" alt="Construction Site 7" />
        <img src="/images/construction_site_8.jpg" alt="Construction Site 8" />
        <img src="/images/construction_site_9.jpg" alt="Construction Site 9" />
      </div>
    </div>
  );
}
