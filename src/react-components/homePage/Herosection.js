// import React, { useEffect, useState, useContext } from 'react';
// import { AuthContext } from '../auth/AuthContext';
// import './style/Herosection.css';
// import backgroundImage from '../../assets/images/abd.jpg';

// const HeroSection = () => {
//   const auth = useContext(AuthContext);
//   const [isUserAdmin, setIsUserAdmin] = useState(false);

//   useEffect(() => {
//     setIsUserAdmin(auth.isAdmin);
//   }, [auth.isAdmin]);

//   const handleCreateSceneClick = () => {
//     // Since we're only showing this button to admins, we can directly redirect
//     console.log("Admin user: Redirecting to create scene");
//     window.location.href = '/spoke'; // Change to your scene editor URL
//   };

//   return (
//     <header 
//       className='hero-section'
//       style={{
//         backgroundImage: `url(${backgroundImage})`, 
//         backgroundSize: 'cover',
//         backgroundPosition: 'center',
//         backgroundRepeat: 'no-repeat'
//       }}
//     >
//       <div className='hero-content'>
//         <h1 className='company-name'>ZapAura</h1>
//         <p className='tagline'>Explore, connect, create: The Metaverse Awaits</p>
        
//         {/* Only render the button if user is admin */}
//         {isUserAdmin && (
//           <button
//             onClick={handleCreateSceneClick}
//             className='btn btn-primary explore-button'
//           >
//             Create Scene
//           </button>
//         )}
//       </div>
//     </header>
//   );
// };

// export default HeroSection;



// Update Herosection.js

import React from 'react';
import './style/Herosection.css';
import backgroundImage from '../../assets/images/abc.jpg'
// import HeroSection from './oldHerosection';

function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-background"></div>
      <div className="container hero-container">
        <div className="hero-content">
          <h1>Welcome to the Future of Learning</h1>
          <p>
            {/* WudFlux is a cutting-edge web-based metaverse platform that enables immersive virtual environments, real-time collaboration, 
            and natural interaction with AI-powered intelligent avatars, all accessible directly through the browser. */}
            WudFlux is a cutting-edge web-based metaverse platform that enables immersive virtual environments, real-time collaboration, and natural interaction with AI-powered intelligent avatars, providing a seamless, 
            high-performance gateway to digital education and social connection all accessible directly through the browser.
          </p>
          <div className="hero-buttons">
            <a href="#" className="btn btn-primary">
              Enter Public Room
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card">
            <img
              src={backgroundImage}
              alt="Virtual metaverse campus visualization"
            />
            <div className="hero-overlay"></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;