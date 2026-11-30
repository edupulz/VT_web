import vtFavicon from '../../assets/favicon_logo.png';

/**
 * Reusable rounded bot message bubble styled with VijayanTech's website palette.
 */
export default function ChatbotMessageBubble({ children, showAvatar = true }) {
  return (
    <div className="flex items-start gap-2.5">
      {showAvatar ? (
        <div className="w-7 h-7 rounded-lg bg-[#EAF2FF] border border-[#BFDBFE]/60 flex items-center justify-center shrink-0 mt-0.5">
          <img src={vtFavicon} alt="" aria-hidden="true" className="w-4 h-4 object-contain" />
        </div>
      ) : (
        <div className="w-7 shrink-0" aria-hidden="true" />
      )}
      <div className="rounded-xl rounded-tl-xs bg-white border border-[#E4E7EC] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#101828] shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
        {children}
      </div>
    </div>
  );
}
