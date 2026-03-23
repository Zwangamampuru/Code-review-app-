/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useEffect, Component } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../Style/hompage.css";

// Import Navbar and SignUpModal
import Navbar from "./Navbar";
import SignUpModal from "./SignUpModel";

interface CrimeVideo {
  url: string;
  news: string;
  thumbnail: string;
}

interface CrimeNews {
  title: string;
  description: string;
  source: string;
  url: string;
}

const YOUTUBE_API_KEY = "AIzaSyC4wdFhk6OnkuhvcuptjqU7EB4to0-KoH0"; 
const NEWS_API_KEY = "effcaea805884d31996075a0b869b19f"; 

const HomePage: React.FC = () => {
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [locationName, setLocationName] = useState("Johannesburg");
  const [todayCrimeVideos, setTodayCrimeVideos] = useState<CrimeVideo[]>([]);
  const [popularCrimeVideos, setPopularCrimeVideos] = useState<CrimeVideo[]>([]);
  const [todayCrimeNews, setTodayCrimeNews] = useState<CrimeNews[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const navigate = useNavigate();

  // Modal handlers
  const openSignupModal = () => setShowSignupModal(true);
  const closeSignupModal = () => setShowSignupModal(false);

  const handleRoleSelect = (role: "client" | "admin") => {
    closeSignupModal();
    if (role === "client") {
      navigate("/client");
    } else if (role === "admin") {
      navigate("/admin");
    }
  };

  // Fetch data from APIs
  useEffect(() => {
    const fetchVideos = async (query: string, maxResults: number = 3) => {
      try {
        const params: any = { 
          part: "snippet", 
          q: query, 
          type: "video", 
          maxResults, 
          key: YOUTUBE_API_KEY,
          safeSearch: "strict"
        };
        
        const res = await axios.get("https://www.googleapis.com/youtube/v3/search", { params });
        
        return res.data.items.map((item: any) => ({
          url: `https://www.youtube.com/embed/${item.id.videoId}`,
          news: item.snippet.title.substring(0, 40) + "...",
          thumbnail: item.snippet.thumbnails?.medium?.url || ""
        }));
      } catch (error) {
        console.error("YouTube API Error:", error);
        // Return mock data
        return [
          {
            url: "https://www.youtube.com/embed/crime-prevention-video-id",
            news: "Community Safety Tips & Crime Prevention Guidelines",
            thumbnail: ""
          },
          {
            url: "https://www.youtube.com/embed/neighborhood-watch-id",
            news: "Neighborhood Watch Success Stories and Programs",
            thumbnail: ""
          },
          {
            url: "https://www.youtube.com/embed/police-safety-id",
            news: "Police Safety Guidelines and Emergency Procedures",
            thumbnail: ""
          }
        ];
      }
    };

    const fetchCrimeNews = async () => {
      try {
        const res = await axios.get("https://newsapi.org/v2/everything", {
          params: {
            q: "crime prevention safety South Africa",
            language: "en",
            pageSize: 3,
            sortBy: "publishedAt",
            apiKey: NEWS_API_KEY,
          },
        });
        
        return res.data.articles.map((article: any) => ({
          title: article.title.substring(0, 50) + "...",
          description: article.description?.substring(0, 100) + "..." || "Read more details about this safety news",
          source: article.source.name.substring(0, 20),
          url: article.url
        }));
      } catch (error) {
        console.error("News API Error:", error);
        // Return mock news data
        return [
          {
            title: "Crime Rate Drops Significantly in Major Cities",
            description: "Recent statistics show a 25% decrease in crime rates across major metropolitan areas over the last quarter",
            source: "BBC News International",
            url: "#"
          },
          {
            title: "Community Safety Initiatives Show Positive Results Nationwide",
            description: "Local community watch programs and neighborhood partnerships are making significant improvements in safety",
            source: "Local News Network",
            url: "#"
          },
          {
            title: "New Technology Innovations Help Prevent Crime Effectively",
            description: "Mobile safety apps and advanced surveillance technology are revolutionizing modern crime prevention methods",
            source: "Tech Times Magazine",
            url: "#"
          }
        ];
      }
    };

    const fetchAllContent = async () => {
      setIsLoading(true);
      
      try {
        const liveVideos = await fetchVideos("crime prevention safety tips", 3);
        const popularVideos = await fetchVideos("community safety South Africa", 3);
        const news = await fetchCrimeNews();
        
        setTodayCrimeVideos(liveVideos);
        setPopularCrimeVideos(popularVideos);
        setTodayCrimeNews(news);
      } catch (error) {
        console.error("Error fetching content:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllContent();
  }, []);

  return (
    <div className="homepage">
      {/* Navigation Bar */}
      <Navbar onSignUpClick={openSignupModal} />

      {/* Sign Up Modal */}
      <SignUpModal 
        isOpen={showSignupModal} 
        onClose={closeSignupModal}
        onRoleSelect={handleRoleSelect}
      />

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">📍 {locationName}</div>
          <h1>CommunityAlert Safety Platform</h1>
          <p>Stay Safe. Stay Informed. Protect Your Community.</p>
          <div className="hero-cta">
            <button onClick={openSignupModal}>Get Started Free</button>
            <button onClick={() => navigate("/client")}>Sign In to Account</button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features">
        <div className="section-header">
          <h2>Key Safety Features</h2>
          <p className="subtitle">Comprehensive tools for community protection</p>
        </div>
        
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🔔</div>
            <h3>Real-Time Alerts</h3>
            <p>Instant crime notifications and emergency updates in your area</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">🛡️</div>
            <h3>Emergency Button</h3>
            <p>One-tap emergency alert with automatic location sharing</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Community Watch</h3>
            <p>Connect with neighbors and local authorities for safety</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon">📊</div>
            <h3>Crime Analytics</h3>
            <p>Detailed crime trends and statistical analysis reports</p>
          </div>
        </div>
      </section>

      {/* Live Crime Videos */}
      <section id="live-crime">
        <div className="section-header">
          <h2>Live Crime Video Updates</h2>
          <p className="subtitle">Latest safety videos and crime prevention content</p>
        </div>
        
        {isLoading ? (
          <div className="loading-container">
            <p>Loading video content...</p>
          </div>
        ) : (
          <div className="videos-grid">
            {todayCrimeVideos.map((video, idx) => (
              <div key={idx} className="video-item">
                <div className="video-wrapper">
                  <iframe 
                    src={video.url}
                    title={`Safety Video ${idx + 1}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
                <div className="video-info">
                  <h3>{video.news}</h3>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BBC News Section */}
      <section className="news-section">
        <div className="section-header">
          <h2>Latest Safety News</h2>
          <p className="subtitle">Breaking news and updates from trusted sources</p>
        </div>
        
        <div className="news-grid">
          {todayCrimeNews.map((news, idx) => (
            <div key={idx} className="news-item">
              <div className="news-icon">📰</div>
              <div className="news-content">
                <h3>{news.title}</h3>
                <p className="news-desc">{news.description}</p>
                <span className="news-source">{news.source}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Videos */}
      <section>
        <div className="section-header">
          <h2>Popular Safety Videos</h2>
          <p className="subtitle">Most watched crime prevention and safety content</p>
        </div>
        
        {isLoading ? (
          <div className="loading-container">
            <p>Loading popular videos...</p>
          </div>
        ) : (
          <div className="videos-grid">
            {popularCrimeVideos.map((video, idx) => (
              <div key={idx} className="video-item">
                <div className="video-wrapper">
                  <iframe 
                    src={video.url}
                    title={`Popular Safety Video ${idx + 1}`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
                <div className="video-info">
                  <h3>{video.news}</h3>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Statistics */}
      <section id="statistics" className="stats-section">
        <div className="section-header">
          <h2>Crime Statistics & Metrics</h2>
          <p className="subtitle">Current safety statistics for {locationName}</p>
        </div>
        
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-number">47</div>
            <h3>Monthly Incidents</h3>
            <p>Reported crime incidents in your area</p>
          </div>
          
          <div className="stat-item">
            <div className="stat-number">8.2</div>
            <h3>Response Time</h3>
            <p>Average emergency response in minutes</p>
          </div>
          
          <div className="stat-item">
            <div className="stat-number">2,458</div>
            <h3>Community Members</h3>
            <p>Active users in your neighborhood</p>
          </div>
          
          <div className="stat-item">
            <div className="stat-number">76%</div>
            <h3>Safety Score</h3>
            <p>Overall community safety rating</p>
          </div>
          
          <div className="stat-item">
            <div className="stat-number">94%</div>
            <h3>Satisfaction</h3>
            <p>User satisfaction rate with service</p>
          </div>
          
          <div className="stat-item">
            <div className="stat-number">12</div>
            <h3>Daily Alerts</h3>
            <p>Average safety notifications sent</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="footer-content">
          <div className="footer-logo">
            <span className="footer-logo-icon">🛡️</span>
            <span className="footer-logo-text">CommunityAlert Safety Platform</span>
          </div>
          <p className="footer-tagline">Your community's safety is our highest priority</p>
          
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#live-crime">Live Videos</a>
            <a href="#statistics">Statistics</a>
            <a href="#news">Safety News</a>
            <a href="#about">About Us</a>
            <a href="#contact">Contact</a>
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms of Service</a>
          </div>
          
          <div className="footer-bottom">
            <p>© {new Date().getFullYear()} CommunityAlert Safety Platform. All rights reserved.</p>
            <p>Stay safe, stay informed, protect your community.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
