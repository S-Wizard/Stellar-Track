import React from 'react';

const SpaceBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 z-[-1] overflow-hidden bg-[#0B0C10]">
      {/* Deep Space Gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,_rgba(69,39,160,0.15),_transparent_50%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,_rgba(0,229,255,0.1),_transparent_40%)]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,_rgba(29,233,182,0.05),_transparent_60%)]"></div>
      
      {/* Stars Layer 1 (Small, slow) */}
      <div 
        className="absolute inset-0" 
        style={{
          backgroundImage: 'radial-gradient(1px 1px at 20px 30px, #fff, rgba(0,0,0,0)), radial-gradient(1px 1px at 40px 70px, #fff, rgba(0,0,0,0)), radial-gradient(1px 1px at 50px 160px, #fff, rgba(0,0,0,0)), radial-gradient(1px 1px at 90px 40px, #fff, rgba(0,0,0,0)), radial-gradient(1px 1px at 130px 80px, #fff, rgba(0,0,0,0))',
          backgroundSize: '200px 200px',
          animation: 'twinkle 4s infinite alternate, drift 150s linear infinite'
        }}
      ></div>

      {/* Stars Layer 2 (Medium, faster) */}
      <div 
        className="absolute inset-0" 
        style={{
          backgroundImage: 'radial-gradient(2px 2px at 150px 150px, #fff, rgba(0,0,0,0)), radial-gradient(2px 2px at 200px 50px, #fff, rgba(0,0,0,0)), radial-gradient(1.5px 1.5px at 300px 250px, #fff, rgba(0,0,0,0))',
          backgroundSize: '400px 400px',
          animation: 'twinkle 3s infinite alternate-reverse, drift 100s linear infinite',
          opacity: 0.6
        }}
      ></div>
    </div>
  );
};

export default SpaceBackground;
