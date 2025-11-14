import './loading.css'; // We will create this CSS file next

export default function Loading() {
  // This is the UI that will be displayed while your pages are loading
  return (
    <div className="loading-overlay">
      <div className="spinner"></div>
      <p></p>
    </div>
  );
}