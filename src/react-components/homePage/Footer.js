// import './style/Footer.css'; // Ensure you have this CSS file
// import React from 'react';
// import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaGoogle, FaGithub } from 'react-icons/fa';

// const Footer = () => {
//     return (
//         <footer className="footer">
//             <div className="footer-content">
//                 <h2>For inquiries or collaboration opportunities, contact us at:</h2>
//                 <p>📧 <a href="mailto:leprof4u@gmail.com" className="email-link">leprof4u@gmail.com</a></p>
//                 <p>We’d love to hear from you!</p>
//                 <div className="social-media">
//                     <a href="https://www.facebook.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaFacebook />
//                     </a>
//                     <a href="https://www.twitter.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaTwitter />
//                     </a>
//                     <a href="https://www.instagram.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaInstagram />
//                     </a>
//                     <a href="https://www.linkedin.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaLinkedin />
//                     </a>
//                     {/* <a href="https://www.google.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaGoogle />
//                     </a>
//                     <a href="https://www.github.com" target="_blank" rel="noopener noreferrer" className="social-icon">
//                         <FaGithub />
//                     </a> */}
//                 </div>
//             </div>
//         </footer>
//     );
// };

// export default Footer;




import React from 'react';
import './style/Footer.css';

function Footer() {
  return (
    <footer id="about-us" className="footer">
      <div className="container footer-container">
        <div className="footer-column">
          <h3 className="footer-logo">WudFlux</h3>
          <p className="footer-mission">
            Transforming learning and collaboration through immersive, 
            web-based metaverse experiences, real-time interaction, and 
            AI-powered digital instruction for individuals and organizations.
          </p>
        </div>

        <div className="footer-column">
          <h4>Features</h4>
          <ul>
            <li><a href="#">Cross-Device Access</a></li>
            <li><a href="#">Full Body Avatar</a></li>
            <li><a href="#">Screen Sharing</a></li>
            <li><a href="#">PDF Presentation</a></li>
            <li><a href="#">Digital Twin Instructor</a></li>
          </ul>
        </div>

        <div className="footer-column">
          <h4>Connect</h4>
          <ul>
            <li><a href="#">Contact Us</a></li>
            <li><a href="#">Support</a></li>
            <li><a href="#">Twitter</a></li>
            <li><a href="#">LinkedIn</a></li>
            <li><a href="#">Email</a></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <p>&copy; {new Date().getFullYear()} WudFlux. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;