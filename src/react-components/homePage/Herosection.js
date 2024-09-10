// import React, { useEffect } from 'react';
// import './style/Herosection.css';
// import { createAndRedirectToNewHub } from '../../utils/phoenix-utils';

// const HeroSection = () => {
//   useEffect(() => {
//     console.log("HeroSection mounted");
//   }, []);

//   const handleExploreClick = () => {
//     console.log("Explore button clicked");
//     createAndRedirectToNewHub(null, null, true);
//   };

//   return React.createElement(
//     'header',
//     { className: 'hero-section' }, // The background image will be set in the CSS
//     React.createElement(
//       'div',
//       { className: 'hero-content' },
//       React.createElement(
//         'h1',
//         { className: 'company-name' },
//         'ZapAura'
//       ),
//       React.createElement(
//         'p',
//         { className: 'tagline' },
//         'Explore, connect, create: The Metaverse Awaits'
//       ),
//       React.createElement(
//         'button',
//         {
//           onClick: handleExploreClick,
//           className: 'btn btn-primary explore-button'
//         },
//         'Try Demo'
//       )
//     )
//   );
// };

// export default HeroSection;
import React, { useEffect } from 'react';
import './style/Herosection.css';

const HeroSection = () => {
  useEffect(() => {
    console.log("HeroSection mounted");
  }, []);

  const handleExploreClick = () => {
    console.log("Explore button clicked");
    window.location.href = '/spoke'; // Redirects directly to the scene editor
  };

  return React.createElement(
    'header',
    { className: 'hero-section' },
    React.createElement(
      'div',
      { className: 'hero-content' },
      React.createElement(
        'h1',
        { className: 'company-name' },
        'ZapAura'
      ),
      React.createElement(
        'p',
        { className: 'tagline' },
        'Explore, connect, create: The Metaverse Awaits'
      ),
      React.createElement(
        'button',
        {
          onClick: handleExploreClick,
          className: 'btn btn-primary explore-button'
        },
        'Create Scene'
      )
    )
  );
};

export default HeroSection;
