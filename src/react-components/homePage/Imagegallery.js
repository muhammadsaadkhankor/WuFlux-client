// import React, { useEffect, useState } from 'react';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import './style/Imagegallery.css';
// import heroImage from '../../assets/images/devices_icon.png'; 
// import { usePublicRooms } from '../home/usePublicRooms'; 
// import { scaledThumbnailUrlFor } from '../../utils/media-url-utils'; 

// const ImageGallery = () => {
//   const { results: publicRooms } = usePublicRooms();
//   const [roomsData, setRoomsData] = useState([]);

//   useEffect(() => {
//     if (publicRooms && publicRooms.length > 0) {
//       const formattedRooms = publicRooms.map((room) => {
//         const url = `/hub.html?hub_id=${room.id}`;  
//         console.log(`Room URL: ${url}`); 

//         return {
//           img: scaledThumbnailUrlFor(room.images?.preview?.url || heroImage),  // Use room image or a default image
//           url,  // Assign the constructed URL
//           title: room.name || "Untitled Room", 
//         };
//       });
//       setRoomsData(formattedRooms);
//     }
//   }, [publicRooms]);

//   return React.createElement(
//     'div',
//     { id: 'gallery', className: 'introtitle' },
//     React.createElement(
//       'div',
//       { className: 'gallery-header' },
//       React.createElement('span', { className: 'expmessage' }, 'Experiences made for'),
//       React.createElement('img', { src: heroImage, alt: 'Hero', className: 'below-title-image' }),
//       React.createElement('h1', { className: 'introtitle_' }, 'Explore and uncover the hidden worlds of space')
//     ),
//     React.createElement(
//       'div',
//       { className: 'gallery-container' },
//       roomsData.map((room, index) =>
//         React.createElement(
//           'a',
//           {
//             href: room.url,
//             key: index,
//             target: '_blank',
//             rel: 'noopener noreferrer',
//             className: 'gallery-card'
//           },
//           React.createElement(
//             'div',
//             { className: 'gallery-card-inner' },
//             React.createElement('img', { src: room.img, alt: `Room ${index + 1}`, className: 'card-image' }),
//             React.createElement('div', { className: 'gallery-card-label' }, room.title)
//           )
//         )
//       )
//     )
//   );
// };

// export default ImageGallery;

import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style/Imagegallery.css';
import heroImage from '../../assets/images/devices_icon.png'; 
import { usePublicRooms } from '../home/usePublicRooms'; 
import { scaledThumbnailUrlFor } from '../../utils/media-url-utils'; 

const ImageGallery = () => {
  const { results: publicRooms } = usePublicRooms();
  const [roomsData, setRoomsData] = useState([]);

  useEffect(() => {
    if (publicRooms && publicRooms.length > 0) {
      // Sort rooms by member_count like in the HomePage
      const sortedRooms = publicRooms.sort((a, b) => b.member_count - a.member_count);

      // Format the room data for display
      const formattedRooms = sortedRooms.map((room) => {
        // Dynamically construct URL as done in HomePage.js
        const url = `/rooms/${room.id}`; // Assuming rooms are accessed through a '/rooms/:id' pattern
        console.log(`Room URL: ${url}`);

        return {
          img: scaledThumbnailUrlFor(room.images?.preview?.url || heroImage),  // Use room image or a default image
          url,  // Assign the constructed URL
          title: room.name || "Untitled Room", 
          memberCount: room.member_count // Display member count (optional)
        };
      });

      setRoomsData(formattedRooms);
    }
  }, [publicRooms]);

  return (
    <div id="gallery" className="introtitle">
      <div className="gallery-header">
        <span className="expmessage">Experiences made for</span>
        <img src={heroImage} alt="Hero" className="below-title-image" />
        <h1 className="introtitle_">Explore and uncover the hidden worlds of space</h1>
      </div>
      <div className="gallery-container">
        {roomsData.map((room, index) => (
          <a
            href={room.url}
            key={index}
            target="_blank"
            rel="noopener noreferrer"
            className="gallery-card"
          >
            <div className="gallery-card-inner">
              <img src={room.img} alt={`Room ${index + 1}`} className="card-image" />
              <div className="gallery-card-label">
                <h3>{room.title}</h3>
                {/* Display member count if available */}
                {room.memberCount && <p>{room.memberCount} members</p>}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
};

export default ImageGallery;