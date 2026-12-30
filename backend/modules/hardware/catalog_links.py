from __future__ import annotations

BRAND_LINKS: dict[str, dict[str, str]] = {
    "Dell": {
        "catalog": "https://www.dell.com/en-us/shop/scc/sc/laptops",
        "support": "https://www.dell.com/support/home/en-us",
    },
    "HP": {
        "catalog": "https://www.hp.com/us-en/shop/cat/laptops",
        "support": "https://support.hp.com/us-en/drivers",
    },
    "Lenovo": {
        "catalog": "https://www.lenovo.com/us/en/laptops/",
        "support": "https://pcsupport.lenovo.com/",
    },
    "Apple": {
        "catalog": "https://www.apple.com/mac/",
        "support": "https://support.apple.com/mac",
    },
    "ASUS": {
        "catalog": "https://www.asus.com/laptops/",
        "support": "https://www.asus.com/support/",
    },
    "Acer": {
        "catalog": "https://www.acer.com/us-en/laptops",
        "support": "https://www.acer.com/us-en/support",
    },
    "MSI": {
        "catalog": "https://www.msi.com/Laptops",
        "support": "https://www.msi.com/support",
    },
    "Microsoft": {
        "catalog": "https://www.microsoft.com/en-us/surface",
        "support": "https://support.microsoft.com/en-us/surface",
    },
    "Huawei": {
        "catalog": "https://consumer.huawei.com/en/laptops/",
        "support": "https://consumer.huawei.com/en/support/",
    },
    "Samsung": {
        "catalog": "https://www.samsung.com/us/computing/galaxy-books/",
        "support": "https://www.samsung.com/us/support/",
    },
    "Razer": {
        "catalog": "https://www.razer.com/pc/gaming-laptops",
        "support": "https://mysupport.razer.com/",
    },
    "LG": {
        "catalog": "https://www.lg.com/us/laptops",
        "support": "https://www.lg.com/us/support",
    },
    "Gigabyte": {
        "catalog": "https://www.gigabyte.com/Laptop",
        "support": "https://www.gigabyte.com/Support",
    },
    "Toshiba / Dynabook": {
        "catalog": "https://us.dynabook.com/laptops/",
        "support": "https://support.dynabook.com/",
    },
    "Fujitsu": {
        "catalog": "https://www.fujitsu.com/global/products/computing/pc/",
        "support": "https://support.ts.fujitsu.com/",
    },
    "VAIO / Sony": {
        "catalog": "https://us.vaio.com/",
        "support": "https://us.vaio.com/pages/support",
    },
    "Xiaomi": {
        "catalog": "https://www.mi.com/global/product-list/laptops/",
        "support": "https://www.mi.com/global/support/",
    },
    "Honor": {
        "catalog": "https://www.honor.com/global/laptops/",
        "support": "https://www.honor.com/global/support/",
    },
    "Panasonic": {
        "catalog": "https://na.panasonic.com/us/computers-tablets-handhelds/computers",
        "support": "https://na.panasonic.com/us/support/toughbook",
    },
    "Framework": {
        "catalog": "https://frame.work/",
        "support": "https://guides.frame.work/",
    },
    "System76": {
        "catalog": "https://system76.com/laptops",
        "support": "https://support.system76.com/",
    },
    "Intel / ASUS NUC": {
        "catalog": "https://www.asus.com/displays-desktops/nucs/",
        "support": "https://www.asus.com/support/",
    },
    "Custom PC": {
        "catalog": "https://pcpartpicker.com/",
        "support": "https://www.intel.com/content/www/us/en/support.html",
    },
}


def get_brand_links(brand: str) -> dict[str, str]:
    return BRAND_LINKS.get(
        brand,
        {
            "catalog": "https://pcpartpicker.com/",
            "support": "https://www.intel.com/content/www/us/en/support.html",
        },
    )
