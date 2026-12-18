import { MessageCircle } from 'lucide-react'

export const WhatsAppFab = ({ href }: { href: string }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label="Business inquiry on WhatsApp"
    className="group fixed bottom-5 right-5 z-40 flex items-center gap-0 overflow-hidden rounded-full bg-red text-white shadow-[0_18px_40px_-12px_rgba(196,22,28,0.8)] transition-all duration-500 hover:gap-2 hover:pr-5 sm:bottom-7 sm:right-7"
  >
    <span className="grid size-14 place-items-center">
      <MessageCircle className="size-6" aria-hidden />
    </span>
    <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-500 group-hover:max-w-48">
      Business inquiry
    </span>
  </a>
)
