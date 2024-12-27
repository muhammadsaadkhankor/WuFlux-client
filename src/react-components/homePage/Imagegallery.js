import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './style/Imagegallery.css';
import heroImage from '../../assets/images/devices_icon.png';
import elg5121Image from '../../assets/images/elg5121.jpg';
import { usePublicRooms } from '../home/usePublicRooms';
import { scaledThumbnailUrlFor } from '../../utils/media-url-utils';

const ImageGallery = () => {
  const { results: publicRooms, loading, error } = usePublicRooms();
  const [nonLectureRooms, setNonLectureRooms] = useState([]);
  const [lectureRooms, setLectureRooms] = useState([]);
  const [showIframe, setShowIframe] = useState(false);
  const [iframeContent, setIframeContent] = useState(null);

  useEffect(() => {
    if (publicRooms && publicRooms.length > 0) {
      const formattedRooms = publicRooms
        .sort((a, b) => b.member_count - a.member_count)
        .map((room) => ({
          img: scaledThumbnailUrlFor(room.images?.preview?.url || heroImage),
          url: room.url ? room.url : `/${room.id}`,
          title: room.name || "Untitled Room",
          memberCount: room.member_count,
          labels: room.labels || []
        }));

      setLectureRooms(formattedRooms.filter(room => 
        room.title.toLowerCase().includes('lecture')
      ));
      
      setNonLectureRooms(formattedRooms.filter(room => 
        !room.title.toLowerCase().includes('lecture')
      ));
    }
  }, [publicRooms]);

  const handleCardClick = (room) => {
    if (!room.url) return;
    
    setIframeContent(
      <iframe
        src={room.url}
        title={room.title}
        width="100%"
        height="500px"
        style={{ border: 'none' }}
      ></iframe>
    );
    setShowIframe(true);
  };

  const handleLectureRoomsClick = () => {
    setIframeContent(
      <div className="lecture-rooms-list">
        <h2>Lecture Rooms</h2>
        {lectureRooms.map((room) => (
          <div
            key={room.url}
            className="lecture-room-item"
            onClick={() => window.open(room.url, '_blank')}
          >
            <img src={room.img} alt={room.title} />
            <span>{room.title}</span>
          </div>
        ))}
      </div>
    );
    setShowIframe(true);
  };

  const closeIframe = () => {
    setShowIframe(false);
    setIframeContent(null);
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div id="gallery" className="introtitle">
      <div className="gallery-header">
        <span className="expmessage">Experiences made for</span>
        <img src={heroImage} alt="Hero" className="below-title-image" />
        <h1 className="introtitle_">Welcome to ZapAura</h1>
      </div>
      
      <div className="bordered-container">
        <div className="main-content">
          {/* Left Column */}
          <div className="left-column">
            <p>
              At ZapAura, we empower learning and innovation through immersive virtual experiences. 
              The name blends the dynamic energy of "Zap" with the illuminating essence of "Aura," 
              symbolizing a vibrant and engaging atmosphere for education in the metaverse.
            </p>
            <p>
              Our platform is designed to revolutionize the way we learn, connect, and grow. 
              Explore a space where knowledge meets creativity, and technology amplifies the 
              educational journey.
            </p>
            <ul>
              <li>
                <strong>Explore:</strong> Dive into interactive virtual environments that bring learning to life.
              </li>
              <li>
                <strong>Connect:</strong> Collaborate with peers, educators, and experts from across the globe.
              </li>
              <li>
                <strong>Create:</strong> Design your own learning experiences and contribute to a growing educational ecosystem.
              </li>
            </ul>
            <p>
              Whether you're a student, teacher, or lifelong learner, ZapAura is your gateway 
              to a future where education transcends boundaries. Discover, innovate, and thrive 
              in a space where curiosity leads the way.
            </p>
          </div>

          {/* Right Column */}
          <div className="right-column">
            <div className="gallery-card" onClick={handleLectureRoomsClick}>
              <div className="gallery-card-inner">
                <img src={elg5121Image} alt="ELG5121" className="card-image" />
                <div className="gallery-card-label">
                  <h3>ELG5121</h3>
                </div>
              </div>
            </div>

            {nonLectureRooms.map((room) => (
              <div 
                key={room.url} 
                className="gallery-card" 
                onClick={() => handleCardClick(room)}
              >
                <div className="gallery-card-inner">
                  <img src={room.img} alt={room.title} className="card-image" />
                  <div className="gallery-card-label">
                    <h3>{room.title}</h3>
                  </div>
                </div>
              </div>
            ))}

            {lectureRooms.length > 0 && (
              <button className="lecture-rooms-button" onClick={handleLectureRoomsClick}>
                View Lecture Rooms
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Iframe Modal */}
      {showIframe && (
        <div className="iframe-modal">
          <div className="iframe-content">
            <button onClick={closeIframe} className="close-button">×</button>
            {iframeContent}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageGallery;