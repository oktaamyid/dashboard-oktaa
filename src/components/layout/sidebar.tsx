"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ChartPieIcon,
  FolderIcon,
  LinkIcon,
  BriefcaseIcon,
  GlobeAltIcon,
  CloudIcon,
  HashtagIcon,
  Cog6ToothIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/outline";
import {
  ChartPieIcon as ChartPieSolidIcon,
  FolderIcon as FolderSolidIcon,
  LinkIcon as LinkSolidIcon,
  BriefcaseIcon as BriefcaseSolidIcon,
  GlobeAltIcon as GlobeAltSolidIcon,
  HashtagIcon as HashtagSolidIcon,
  Cog6ToothIcon as Cog6ToothSolidIcon,
} from "@heroicons/react/24/solid";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon, type IconType } from "@astryxdesign/core/Icon";
import { ASSETS } from "@/lib/assets";

interface SidebarItem {
  name: string;
  icon: IconType;
  selectedIcon: IconType;
  href: string;
}

interface SidebarGroup {
  label: string;
  items: SidebarItem[];
}

const sidebarGroups: SidebarGroup[] = [
  {
    label: "Content",
    items: [
      { name: "Links", icon: LinkIcon, selectedIcon: LinkSolidIcon, href: "/links" },
      { name: "Categories", icon: HashtagIcon, selectedIcon: HashtagSolidIcon, href: "/categories" },
      { name: "API Builder", icon: GlobeAltIcon, selectedIcon: GlobeAltSolidIcon, href: "/api-builder" },
    ],
  },
  {
    label: "Portfolio",
    items: [
      { name: "Projects", icon: FolderIcon, selectedIcon: FolderSolidIcon, href: "/projects" },
      { name: "Experiences", icon: BriefcaseIcon, selectedIcon: BriefcaseSolidIcon, href: "/experiences" },
    ],
  },
  {
    label: "System",
    items: [
      { name: "Subdomains", icon: GlobeAltIcon, selectedIcon: GlobeAltSolidIcon, href: "/subdomains" },
      { name: "Portal Config", icon: Cog6ToothIcon, selectedIcon: Cog6ToothSolidIcon, href: "/profile" },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <SideNav
      collapsible
      resizable={{ defaultWidth: 260, minWidth: 220, maxWidth: 340 }}
      header={
        <SideNavHeading
          heading="OKTAA."
          subheading="Admin Workspace"
          headingHref="/"
          as={Link}
          icon={
            <NavIcon
              icon={
                <Image
                  src={ASSETS.LOGO_LIGHT}
                  alt="Oktaa Logo"
                  width={20}
                  height={20}
                />
              }
            />
          }
        />
      }
      footer={
        <SideNavSection title="External" isHeaderHidden>
          <SideNavItem
            label="Open Portal"
            icon={CloudIcon}
            endContent={<Icon icon={ArrowTopRightOnSquareIcon} size="xsm" />}
            onClick={() => {
              window.open("https://hi.oktaa.my.id/portal", "_blank", "noopener,noreferrer");
            }}
          />
        </SideNavSection>
      }
    >
      <SideNavSection title="Overview" isHeaderHidden>
        <SideNavItem
          label="Dashboard"
          icon={ChartPieIcon}
          selectedIcon={ChartPieSolidIcon}
          href="/"
          as={Link}
          isSelected={pathname === "/"}
        />
      </SideNavSection>

      {sidebarGroups.map((group) => (
        <SideNavSection key={group.label} title={group.label}>
          {group.items.map((item) => (
            <SideNavItem
              key={item.href}
              label={item.name}
              icon={item.icon}
              selectedIcon={item.selectedIcon}
              href={item.href}
              as={Link}
              isSelected={pathname === item.href}
            />
          ))}
        </SideNavSection>
      ))}

      <Divider />
    </SideNav>
  );
}
