// 'use client';
import styles from "./page.module.css";
import HomePage from "./Home";
import Navbar from "../components/components/navbar/Navbar";
import Footer from "../components/components/footer/Footer";


export default function Home() {
  return (
    <div className={styles.page}>
    
      <Navbar />
     <div style={{marginTop: "2rem"}}>
      <HomePage/>
      
     </div>
      <Footer />
    </div>
  );
}
