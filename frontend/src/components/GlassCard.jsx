const GlassCard = ({ children, style = {}, onClick }) => (
  <div
    onClick={onClick}
    className="saas-card"
    style={{ padding: 24, ...style }}
  >
    {children}
  </div>
);

export default GlassCard;
