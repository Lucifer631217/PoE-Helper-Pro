import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Play,
    Pause,
    RotateCcw,
    Check,
    Settings,
    Eye,
    EyeOff,
    Sword,
    X,
    Minus,
    GripVertical,
    Sun,
    Moon,
    Type,
    FileEdit,
    Save,
    Upload,
    Download,
    Undo2,
    Image as ImageIcon,
    Search,
    Plus,
    Trash2,
    Copy,
    Keyboard,
    Timer,
    ListChecks,
    FolderOpen,
    Eraser,
    Sparkles,
    ArrowRight,
    AlertTriangle,
    RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) { return twMerge(clsx(inputs)); }

import { CheatsheetViewer } from './CheatsheetViewer';

const isElectron = !!(window.electronAPI && window.electronAPI.isElectron);
const APP_VERSION = '1.0.7';

// ============================================================
// 預設攻略資料
// ============================================================
function parseBuiltInGuideText(text) {
    const guide = {};
    let currentTitle = '';

    text.trim().replace(/\r\n/g, '\n').split('\n').forEach((rawLine) => {
        const line = rawLine.trim();
        if (!line) return;

        const heading = line.match(/^##\s+(.+)$/);
        if (heading) {
            currentTitle = heading[1].trim();
            guide[currentTitle] = [];
            return;
        }

        if (!currentTitle) return;
        const task = line.replace(/^\d+[.)]\s*/, '').trim();
        if (task) guide[currentTitle].push(task.startsWith('※') ? task : `● ${task}`);
    });

    return guide;
}

const DEFAULT_GUIDE = parseBuiltInGuideText(`
## 第一章
1. 延岸跑，路上開箱子拿技能石，開門進城 。
2. 出城到 暮光海灘，不打小怪一直跑到傳送點 。
3. 跑到 炙熱鹽沼，開始打怪並拿三個螺開路，進 海潮地穴 踩傳送點 。
4. 傳送回 暮光海灘，往下跑到 海潮孤島，殺拿醫藥箱 。
5. 回城找人拿跑藥和技能石 。
6. 傳送到 海潮地穴，跑到中間開傳送門（或水聲之淵門口開門，別進去一會兒才來）。
7. 形往上跑到 沉寂海崖 踩點，殺掉圖騰跑進 碎岩山坡 。
8. 踩點後一路跑到 禁靈之獄下層，走幾步踩點回城 。
9. 走傳送門回到 海潮地穴，往剛才出口相反的方向跑去地洞二層 水聲之淵，殺蟹（天賦點任務）。
10. 回城傳送去 禁靈之獄下層 (帝王迷宮試煉1) 。
11. 解完試煉出來一路跑去上層殺 典獄長 。
12. 殺完出口踩點回城拿位移技能 。
13. 傳送 監獄大門，跑到 魅影船墓 踩傳送點 。
14. 下 魅影船墓洞穴 拿任務物品，跑上地面。往上一直跑到 怨憤之窟 。
15. 踩點傳送回 魅影船墓，向右找到船長殺之（天賦點任務）。
16. 傳送回 怨憤之窟，向右跑到 怨憤之窟深處，向右跑，殺關底首領（職業玩家到這裡20分鐘左右）。

## 第二章
1. 往上跑到森林營地 。
2. 出城跑到 前哨原野 。
3. 往右進入 危機岔路，踩點回城回到 前哨原野 。
4. 在地圖中找到 獸穴，殺白野獸 。
5. 找人拿跑瓶 。
6. 傳送去 危機岔路，沿路往左上跑進入 罪孽之殿 。
7. 中心傳送點的右上方進入 罪孽之殿二層 (帝王迷宮試煉2) 。
8. 解完迷宮出來殺掉第二層的首領 。
9. 回城向左穿過 河道（踩傳送點），沿路跑進入 西部密林 。
10. 沿路去踩點，然後往右下跑到牆，延著牆往右上進入到 織網者巢穴 殺蜘蛛首領 。
11. 回城傳送到 危機岔路，往右下過兩張圖到 寂靜陵墓一層 (帝王迷宮試煉3) 。
12. 傳回 危機岔路，往右到 河畔斷橋，沿著路跑踩傳送點後到底殺掉盜賊 。
13. 回城 河道，往上跑到 濕地，直走殺盜賊 。
14. 在濕地跑踩點傳送 西部密林 。
15. 走剩下的方向跑去幫忙或殺死艾莉亞（殺掉獲得2天賦點）。
16. 沿著牆跑去路口殺黑旗軍回森林營地找艾米爾拿開路道具 。
17. 傳送到 濕地，往上開樹根進入 瓦爾廢墟，過通道到達 北部密林 踩點 。
18. 傳送回第一章獅眼守望拿天賦點 。
19. 傳到 北部密林 沿著牆跑到 瀑布洞穴（注意，不是驚魂樹洞）(跑速工藝)，穿過它來到 古金字塔 。
20. 上樓頂殺首領 。
21. 回城傳送去第三章（37分鐘左右）。

## 第三章
1. 往上跑與人對話然後進入 。
2. 進城以後直接從上面的出口進入 貧民窟 。
3. 穿過 貧民窟 到 火葬場 (帝王迷宮試煉4) 。
4. 解完試煉出來殺派蒂，回程拿下水道鑰匙 。
5. 回 貧民窟，進入下水道 。
6. 拿了3個半身像（天賦點任務）再跑出 市集地帶 踩點 。
7. 進入 黑石陵墓一層 (帝王迷宮試煉5) 。
8. 傳送回市集，直接跑到 激戰廣場 。
9. 踩點，旁邊貨車拿任務物品，往上跑進 不朽海港 拿硫酸 。
10. 回城，拿技能書 。
11. 傳送 激戰廣場，往右上進入 日曜神殿 。
12. 跑到2樓對話拿項鍊和任務物品 。
13. 傳回下水道，往左去 烏旗兵營 踩點 。
14. 往上跑殺掉將軍，繼續往上跑進入 月影神殿 。
15. 跑到二樓殺派蒂 。
16. 回城拿獎勵，去藏身處工藝補電抗 。
17. 傳送 烏旗兵營，向右跑到 皇家花園，踩點後向左上跑 (帝王迷宮試煉6) 。
18. 回到 皇家花園 往右跑進入 神權之塔 。
19. 衝到頂殺神主（60分鐘左右）。

## 第四章
1. 向北直衝進城直接往左去 乾涸湖岸，殺掉福爾 。
2. 回城，跑左邊去 漆黑礦坑 。
3. 下二層，先解救靈魂（天賦點任務），再去 水晶礦脈 。
4. 踩點，進 德瑞索的環境 。
5. 進 大競技場，踩了點就傳送回 水晶礦脈 。
6. 進 岡姆的幻境，一路跑到底殺岡姆 。
7. 回城，傳送去 大競技場，殺德瑞索 。
8. 回城，傳送去 水晶礦脈，開啟 巨獸沼澤 。
9. 衝沖沖，殺派蒂-3小王-馬拉凱 。
10. 回城往上和人對話，跑出城開傳送器去第五章（1:20 左右）。

## 第五章
1. 奴役監牢 跑到底殺首領進城 。
2. 直接走左邊出口去 鎮壓地帶，先找到探測棒（天賦點任務）。
3. 鎮壓地帶 殺首領，去 奧瑞亞大廣場 。
4. 往右上跑到 神聖大教堂 。
5. 右邊形迴路走進 無罪之室 。
6. 貼牆跑到 潔白聖殿 殺爆伊爾莉斯 。
7. 右下出門跑去 焚燒大教堂 。
8. 向上跑個倒形迴路找到 大廣場廢墟 。
9. 貼牆走左邊一點點路進入 葬骨禮堂（門口有傳送點）。
10. 拿純淨之印，回城拿獎勵 。
11. 去過帝王迷宮 。
12. 傳送回  大廣場廢墟，往左過橋往左下進入 聖物間，拿到三件奇塔弗的折磨（天賦點任務）。
13. 傳送回  大廣場廢墟，往左邊過橋左上找到去 聖堂屋頂。
14. 直線跑去奇塔弗房間 。
15. 打完去藏身處補抗性，然後找過劇情（1:40 左右）。

## 第六章
1. 右邊出去 暮光海灘，跑到 炙熱鹽沼 。
2. 殺長老，直奔 卡魯堡壘 。
3. 殺進卡魯堡壘，進入 破碎山脊 。
4. 踩了點直接開回城卷，左邊出門全清 絕望岩灘 。
5. 傳送 破碎山脊，跑到 禁靈之獄 (殘酷帝王試煉1) 。
6. 做完試煉直接跑 薛朗監塔 塔頂，殺薛朗的創造物 。
7. 監獄大門 踩點，回城拿4連頭。
8. 傳送 監獄大門，沿著牆進 飲焰者的災變山谷 殺羊人首領（天賦點任務）。
9. 回到 監獄大門，沿路跑到 西部密林/河道，踩點，往左上進入 濕地
10. 進入 纏盤蛛絲洞 殺傀儡女王首領（天賦點任務）。
11. 傳送 河道，向東穿過 南部森林 進入 忿怒山洞 拿黑旗 。
12. 穿過洞窟，到 絕望烽塔 。
13. 送火炬，下樓和港口船邊的人對話航行到 海洋王堡礁 。
14. 跑到首領房間打完，回城直接傳送到第七章（2:00 左右）。

## 第七章
1. 進入 橋墩營地 。
2. 往上出城到 河畔斷橋，沿著路跑，遇到銀色吊墜就拿了（暴擊瓶任務），然後繼續回到路上跑到 危機叉路 。
3. 在 危機叉路 沿著路跑到傳送點，往下進入 墮道遺跡 。
4. 再沿路跑到 寂靜陵墓 (殘酷帝王試煉2) 。
5. 做完試煉，繼續在寂靜陵墓裡面找到石棺下樓，拿任務物品馬雷格羅的地圖 。
6. 回城傳送去 危機叉路，往上跑到 罪孽之殿一層 。
7. 開地圖進去打死垃圾藝人 。
8. 傳送回一層，跟斯科對話，進入 罪孽之殿二層 (殘酷帝王試煉3) 。
9. 做完試煉通過二層跑 獸穴，進入 旱木原野。
10. 沿著路跑到 堡壘營地 殺賊 。
11. 進入 北部密林，在 驚魂樹洞 門口開個傳送門，然後貼牆跑到 堤道 。
12. 在堤道找到 奇夏拉之星（天賦點任務），然後進 瓦爾城市 。
13. 找到廢墟入口傳送點回城，傳送門進 驚魂樹洞 。
14. 收集螢火蟲，下 絕望之巢 殺格魯絲克（天賦點任務）。
15. 回城，拿3個技能書，傳送 瓦爾城市。
16. 開 腐朽寺廟，直跑樓底殺蜘蛛首領。
17. 殺完回城傳送第八章（2:20 左右）。

## 第八章
1. 到薩恩營地 。
2. 走左下進入 腐化渠道，一路去殺首領 。
3. 殺完出口往右，進入 啟程碼頭，拿十字架，然後找到 甦醒奇點 葬愛（天賦點任務），接著繼續前進到 糧儲關口 殺古靈軍團（天賦點任務）。
4. 傳送回 腐化渠道 往左下，去 宏偉行道 。
5. 從下面繞個大圈，進入 大浴堂 (無情帝王試煉1) 。
6. 做完試煉，往相反的方向去 月影神廣場 踩點 。
7. 回到 大浴堂 ，找到 空中花園 殺了水銀首領（天賦點任務）。
8. 傳送 月影神廣場 一路往上，進入 月影神殿 。
9. 下二層，殺首領拿月影之石 。
10. 回城，傳送 月影神廣場 。
11. 往下跑到 海港大橋，穿過大橋到 日曜神廣場 。
12. 朝上一直跑到 日曜神殿，衝二層殺首領拿太陽 。
13. 回城，傳月影神廣場，往下跑到 海港大橋。
14. 進大橋的 天壇 首領房間殺之 。
15. 出口，去第九章（2:40 左右）。

## 第九章
1. 可選跑殘酷帝王試煉，不急需昇華的也可以留到奇塔弗之前再跑 。
2. 朝上跑出城去 下沉地區 ，進入 瓦斯提里荒漠 找到 風暴之刃 並踩點 。
3. 形路線往上跑到 山麓 。
4. 往上跑踩完點，繼續跑到 沸騰湖泊 殺了石化雞 。
5. 傳送回  瓦斯提里荒漠 找到被風暴阻擋的路，回城拿風暴之瓶開路，然後殺了蝎子首領（天賦點任務）。
6. 傳送去 山麓，向左跑進入 隧道遣跡 (無情帝王試煉2) 。
7. 隧道遣跡向左上跑，踩點，然後回頭做完試煉再進入 廢棄挖石場 。
8. 跑到地圖中間踩點，往左跑貼牆找到 颶風神殿 首領房間殺了（天賦點任務）。
9. 回 廢棄挖石場 往上走進入 破損煉油廠 。
10. 殺了 破損煉油廠 首領，拿粉末，回城傳送 廢棄挖石場 。
11. 跟罪對話進入 獸穴之腹，一直跑進 腐敗之核 。
12. 殺3小王+關底首領 。
13. 回城傳送第十章（3:25）。

## 第十章
1. 上 聖堂之巔 救班恩 。
2. 向右跑到 殘摧大廣場，向地圖右邊過橋踩點，進入 葬骨禮堂 (無情帝王試煉3) 。
3. 傳送回 殘摧大廣場，（在尖塔出口下來這一側）左下跑到 鎮壓地帶，殺房間裡的叛徒首領（天賦點任務）。
4. 傳送回 殘摧大廣場，不過橋向右邊跑到 焚燒大教堂 。
5. 進入 褻瀆之室 。
6. 繞一圈找到 潔白聖殿 殺純淨之神首領，拿 純淨之杖 回城 。
7. 可選跑無情帝王試煉，也可以攢點裝備以後再跑 。
8. 傳送 殘摧大廣場，向右走幾步跟善對話，過兩張圖殺奇塔弗（殺完後抗性總降30%）。
※ 終章提醒：打 /passives 確認 24 點天賦是否拿齊！
`);

const POE2_GUIDE = {
    "PoE2 第一章：奧格姆": [
        "● 河岸：擊敗教學頭目，抵達皆伐營地，整理初始技能與裝備。",
        "● 皆伐：擊敗 腐敗獸群．貝伊拉，取得 +10% 冰冷抗性。 [藍:+10% 冰冷抗性]",
        "● 泥沼陋居：擊敗吞噬者，補充初期寶石與資源；速通可略過。 [選做]",
        "● 葛瑞爾林：開傳送點，確認受困的黑衣幽魂，前往赤谷。",
        "● 赤谷：收集三個任務符文並擊敗鏽王，返回葛瑞爾林推進解救任務。",
        "● 纏縛陰林：解救黑衣幽魂後即可直接召喚烏娜開路（不必先返回皆伐）→通往不朽帝國之墓。",
        "● 不朽帝國之墓：分別探索政務官陵墓和配偶的墓室，擊敗兩處頭目，返回墓地完成守墓人戰鬥。",
        "● 獵場：擊敗 鴉鈴，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 弗雷索恩：完成祭壇事件，擊敗迷霧之王，使用獎勵道具取得 +30 精魂。 [青:+30 精魂]",
        "● 奧格姆農地：找到烏娜的魯特琴，回城交付，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 奧格姆村：取回鐵匠工具，解鎖回收台。 [選做]",
        "● 奧格姆村：擊敗處刑者，前往宅第壁壘。",
        "● 宅第壁壘：尋找奧格姆宅第入口。",
        "● 奧格姆宅第：擊敗 存活儀式．燭光，取得 +20 最大生命。 [藍:+20 最大生命]",
        "● 擊敗 吉恩諾伯爵。戰前更新生命藥劑、檢查冰冷抗性及護符；迷霧階段以走位避開突襲。 [紅:章節終王]",
        "● 回城完成對話，前往第二章。"
    ],
    "PoE2 第二章：瓦斯提里": [
        "● 瓦斯提里郊區：擊敗區域頭目，登上阿杜拉車隊。",
        "● 利用車隊地圖移動至莫頓挖石場，進入莫頓礦坑並完成救援相關任務。",
        "● 叛徒之路：前往哈拉妮關口。",
        "  ● 叛徒之路：解開封印並擊敗 叛徒．芭芭拉，取得試煉入場道具；回車隊選擇絲克瑪試煉，完成後操作昇華祭壇。 [紅:昇華試煉]",
        "● 哈拉妮關口：清除守門頭目，確認沙暴阻擋路線，開啟號角素材任務。",
        "● 凱斯城：擊敗 蟒蛇女王．卡巴拉，取得 2 點天賦點。 [金:2點天賦點]",
        "● 凱斯城 → 失落之城 → 掩埋神殿：擊敗頭目，取得水之精華。[金:部族聖物]",
        "● 乳齒象惡地 → 骨坑：擊敗雙頭目，取得號角所需素材(象牙)。[金:部族聖物]",
        "● 收集兩種部族聖物，在泰坦之谷祭壇交付，選取護符相關獎勵。 [金:永久獎勵]",
        "● 泰坦之谷：啟動三處封印，進入泰坦石窟，擊敗頭目並取得紅寶石素材。",
        "● 回車隊組裝號角，在車頭吹響戰角，解鎖後段路線。",
        "● 戴斯哈：尋找最後的信件(隨機地點)，回城交付，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 悼念之路 → 戴斯哈尖塔，完成區域頭目戰。",
        "  ● 戴斯哈尖塔：尋找卡洛翰的姐妹，取得 +10% 閃電抗性。 [藍:+10% 閃電抗性]",
        "● 無畏隊：擊敗 憎惡者．賈嫚拉。沙暴階段利用友方 NPC 的庇護區域，並注意閃電傷害。 [紅:章節終王]",
        "● 到車隊西北方找黑衣幽魂，找絲克瑪，前往風沙沼澤進入第三章。"
    ],
    "PoE2 第三章：瓦爾叢林": [
        "● 風沙沼澤：抵達高地神塔營地。",
        "  ● 風沙沼澤：尋找特殊怪物附近的寶箱，補充技能插槽資源。 [選做]",
        "● 叢林遺跡：擊敗 神威銀拳，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 劇毒墓穴：取得屍蛇毒液，回城選擇永久增益（暈眩門檻、元素異常門檻或魔力回復相關）。依流派選擇，勿隨意確認。 [金:永久獎勵]",
        "● 感染荒地 → 龍蜥濕地：推進龍蜥頭目及後續入口。",
        "● 混沌神殿：持符合條件的試煉道具完成混沌試煉，確認能取得下一階段昇華點數。 [紅:昇華試煉]",
        "● 吉卡尼的機械迷城：利用靈魂核心啟動機關、開啟通道。",
        "  ● 吉卡尼的機械迷城：擊敗 遺忘的黑顎，取得 +10% 火焰抗性。 [藍:+10% 火焰抗性]",
        "● 吉卡尼的聖域：啟動供能機關、擊敗頭目，取回大型靈魂核心。",
        "● 返回叢林遺跡，用核心解鎖瑪特蘭水道。",
        "● 由瑪特蘭水道進入阿札克泥沼，擊敗沼澤女巫．尹娜杜克，使用道具取得 +30 精魂。 [青:+30 精魂]",
        "● 完成瑪特蘭水道排水機關，返回營地進入淹沒之城。",
        "● 熔岩寶庫：依裝備製作需求完成支線。 [選做]",
        "● 污垢頂峰：擊敗國民女友，取得神殿所需道具。回城找艾瓦。",
        "● 科佩克神殿：避開中央高傷害區域，擊敗太陽祭司，完成對話並進入時間傳送門。",
        "● 奧札爾 → 阿戈拉：探索過去的瓦爾城市。",
        "● 取得犧牲之心，在阿戈拉祭壇使用儀式匕首完成獻祭，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 漆黑密室：擊敗皇家奇術師．多里亞尼，完成章末對話，前往金司馬區。 [紅:章節終王]"
    ],
    "PoE2 第四章：群島": [
        "● 金司馬區：完成初始對話並開啟航行地圖。",
        "● 凱吉灣／旅程之末相關任務：完成圖騰、救援與頭目事件，取得 2 點天賦點。若任務要求先前往其他島嶼，依遊戲追蹤順序處理。 [金:2 點天賦點]",
        "● 金氏島 → 火山迷窟：取得第三敕令相關碎片；路過地圖碎片時拾取。",
        "● 瓦卡帕努島 → 吟謠洞窟：完成頭目及救援事件，收集敕令相關任務物品。",
        "  ● 瓦卡帕努島：完成鯊魚相關支線，交付魚鰭，選擇岡姆或拉奇亞塔相關永久增益；數值以當前遊戲提示為準。 [金:永久獎勵]",
        "● 悉妮蔻拉之眼：完成相關互動，取得 +5% 最大魔力。 [藍:+5% 最大魔力]",
        "● 亡者之殿：擊敗 白之亞瑪。[抗性或能力*3]",
        "● 祖靈的試煉：完成試煉並與悉妮蔻拉對話，取得 2 點天賦點。 [金:2 點天賦點]",
        "● 廢棄監獄：尋找禮拜堂，選擇生命或魔力藥劑回復 +30% 的獎勵。 [金:永久獎勵]",
        "● 單獨禁閉室：擊敗叛徒頭目，補齊敕令碎片。",
        "● 伯勞鳥之島：完成救援事件，收集地圖碎片，回城推進島嶼解鎖。",
        "● 阿拉塔斯 → 挖掘：擊敗祭司頭目，回金司馬區推進劇情。",
        "● 尼加卡努 → 部族之心：擊敗 圖克哈瑪酋長．塔瓦凱，回城與黑衣幽魂對話。 [紅:章節終王]",
        "● 腐化之島、掠奪者之角、布琳洛特海灣：依任務解鎖與資源需求探索，非本攻略確認的必要主線步驟。 [選做]"
    ],
    "PoE2 第五章：重返奧瑞亞": [
        "● 奧瑞亞港口 → 避難所：登陸港口救下西德魯斯（Cedrus），進入避難所與黑衣幽魂等 NPC 會合（區域等級 54～60）。",
        "● 污水渠（The Cisterns）：擊敗「害獸領主」推進主線。",
        "  ● 恢復補給線（支線）：打掉污水渠堵塞處的蟑螂巢，回城找艾爾維尼（Elwynian）喝下藥罈，取得 +5% 最大生命。 [藍:+5% 最大生命]",
        "● 庇護所廣場 → 衛士角鬥場（The Grand Arena）：擊敗瑟拉克斯（Thrax），取得 2 點武器配置天賦點。 [金:2 點天賦點]",
        "● 神聖墓穴 → 枯萎地穴（The Blighted Crypt）：擊敗頭目並取得寶物 Gemcrust Skull，獲得 +40 精魂。 [金:+40 精魂]",
        "● 墮落莊園 → 享樂之登（The Den of Pleasure）→ 地下墓穴：擊敗 Armando，取得 2 點武器配置天賦點。 [金:2 點天賦點]",
        "● 永恆萬神殿（Eternal Pantheon）：完成雕像解謎，開啟通往守護神廣場的道路。",
        "● 守護神廣場（Square of the Saviour）：擊敗 救世主魯梅瑞斯（Lumerius）。建議優先撐高電抗與火抗，二階段 70% / 30% 血量時注意火焰安全區並用翻滾穿過雷射。 [紅:章節終王]"
    ],
    "PoE2 第六章：邪獸末日": [
        "● 殘存之地（All That Remains）：與黑衣幽魂對話開啟最終主線「湮滅邊緣」（區域等級 61～64）。",
        "● 腐化開闊地（Corrupted Expanse）：由此分支出三個夢境，可依任意順序攻略解救同伴：",
        "  ● 阿莎拉的夢境（Asala's Dream）：擊敗 神聖瑟克瑪．阿莎拉，開啟繭解救阿莎拉。",
        "  ● 多里亞尼的夢境（Doryani's Dream）：擊敗 多里亞尼，開啟繭解救多里亞尼。",
        "  ● 塔瓦凱的夢境（Tavakai's Dream）：擊敗 塔瓦凱，開啟繭解救塔瓦凱。",
        "● 奧莉安娜的夢境（Oriana's Dream）：完成三夢境後進入，擊敗 破碎者奧莉安娜，取得 2 點武器配置天賦點。 [金:2 點天賦點]",
        "● 邪獸領域 → 夢魘樞紐（Nexus of Nightmare）：建議將火、冰、電三抗撐滿（血量建議 1500+），挑戰三階段最終頭目 邪獸（The Beast）；二階段注意遠離血池並利用場上石柱擋光線（石柱擋兩次後會爆炸）。 [紅:章節終王]",
        "● 齊古拉特避難所（Ziggurat Refuge）：擊敗邪獸後傳送至此終局城鎮，找多里亞尼領取首顆換界石進入輿圖終局。"
    ],
    "輿圖前最終檢查": [
        "● 任務獎勵合計：[金:24武器套裝天賦點] [金:100 精魂]",
        "● 確認章節任務獎勵。"
    ]
};

const BUILT_IN_GUIDES = {
    poe2: {
        id: 'poe2',
        name: 'PoE2 開荒',
        badge: 'PoE2',
        description: 'ACT 1-6 主線章節路線',
        guide: POE2_GUIDE
    },
    poe1: {
        id: 'poe1',
        name: 'PoE1 開荒',
        badge: 'PoE1',
        description: 'ACT 1-10 經典章節路線',
        guide: DEFAULT_GUIDE
    }
};

// ============================================================
// LocalStorage
// ============================================================
const STORAGE_KEY = 'poe_helper_config';
const GUIDE_KEY = 'poe_helper_guide';
const GUIDE_LIBRARY_KEY = 'poe_helper_guide_library_v2';
function loadConfig() { try { const r = localStorage.getItem(STORAGE_KEY); if (r) return JSON.parse(r); } catch (e) { } return null; }
function saveConfig(d) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (e) { } }
function loadGuide() { try { const r = localStorage.getItem(GUIDE_KEY); if (r) return JSON.parse(r); } catch (e) { } return null; }
function saveGuide(d) { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(d)); } catch (e) { } }
function migrateLegacyConfig(config) {
    if (!config) return null;
    const next = { ...config };
    const moveGuideScopedState = (key) => {
        if (!next[key]?.custom_legacy) return;
        next[key] = { ...next[key], poe1: next[key].poe1 ?? next[key].custom_legacy };
        delete next[key].custom_legacy;
    };

    if (next.activeGuideId === 'custom_legacy') next.activeGuideId = 'poe1';
    moveGuideScopedState('actIdxByGuide');
    moveGuideScopedState('checkedByGuide');
    return next;
}
function cloneGuideLibrary(library) { return Object.fromEntries(Object.entries(library).map(([id, guide]) => [id, { ...guide, guide: { ...guide.guide } }])); }
function migrateLegacyGuideIntoDefault(builtIns, saved = {}) {
    const migrated = { ...saved };
    const legacyGuide = migrated.custom_legacy?.guide || loadGuide();

    Object.keys(builtIns).forEach((id) => {
        if (migrated[id] && !migrated[id].customEdited) delete migrated[id];
    });

    if (legacyGuide && !migrated.poe1?.customEdited) {
        migrated.poe1 = {
            ...builtIns.poe1,
            ...(migrated.poe1 || {}),
            guide: legacyGuide,
            description: '由舊版自訂攻略移轉為 PoE1 預設攻略',
            customEdited: true
        };
    }

    if (migrated.custom_legacy) delete migrated.custom_legacy;
    try { localStorage.removeItem(GUIDE_KEY); } catch (e) { }

    return migrated;
}
function loadGuideLibrary() {
    const builtIns = cloneGuideLibrary(BUILT_IN_GUIDES);
    try {
        const raw = localStorage.getItem(GUIDE_LIBRARY_KEY);
        if (raw) {
            const saved = JSON.parse(raw);
            const migrated = migrateLegacyGuideIntoDefault(builtIns, saved);
            const library = { ...builtIns, ...migrated };
            if (saved.custom_legacy || localStorage.getItem(GUIDE_KEY)) saveGuideLibrary(library);
            return library;
        }
    } catch (e) { }

    const legacyGuide = loadGuide();
    if (legacyGuide) {
        const library = { ...builtIns, ...migrateLegacyGuideIntoDefault(builtIns, { poe1: { ...builtIns.poe1, guide: legacyGuide, description: '由舊版自訂攻略移轉為 PoE1 預設攻略', customEdited: true } }) };
        saveGuideLibrary(library);
        return library;
    }

    return builtIns;
}
function saveGuideLibrary(library) {
    try { localStorage.setItem(GUIDE_LIBRARY_KEY, JSON.stringify(library)); } catch (e) { }
}

// ============================================================
// 任務文字語意高亮 (僅視覺呈現，不改動原始任務 key)
// ============================================================
const HIGHLIGHT_TOKEN_RE = /([（(][^）)]+[）)]|[\[【][^\]】]+[\]】])/g;

function getSemanticTagClass(segment) {
    if (/天賦點|技能書/.test(segment)) return 'poe-tag-passive';
    if (/精魂/.test(segment)) return 'poe-tag-spirit';
    if (/抗性|最大生命|藥劑|跑速|工藝/.test(segment)) return 'poe-tag-resist';
    if (/試煉|昇華|迷宮/.test(segment)) return 'poe-tag-trial';
    if (/獎勵|暗金|珠寶|富豪|崇高|暴擊瓶|Buff/i.test(segment)) return 'poe-tag-passive';
    return null;
}

function parseExplicitBracketTag(inner) {
    const colorMatch = inner.match(/^(金|黃|青|綠|藍|紅)[:：]\s*(.+)$/);
    if (colorMatch) {
        const colorKey = colorMatch[1];
        const label = colorMatch[2].trim();
        const classMap = {
            '金': 'poe-tag-passive',
            '黃': 'poe-tag-passive',
            '青': 'poe-tag-spirit',
            '綠': 'poe-tag-spirit',
            '藍': 'poe-tag-resist',
            '紅': 'poe-tag-trial'
        };
        return { label, tagClass: classMap[colorKey] || 'poe-tag-passive' };
    }
    return { label: inner, tagClass: getSemanticTagClass(inner) || 'poe-tag-passive' };
}

function renderFormattedTask(rawTask) {
    const cleaned = rawTask.trimStart().replace(/^[●•]\s*/, '');
    const parts = cleaned.split(HIGHLIGHT_TOKEN_RE);
    return parts.map((part, idx) => {
        if (!part) return null;
        if (/^[\[【].+[\]】]$/.test(part)) {
            const inner = part.slice(1, -1).trim();
            if (inner) {
                const { label, tagClass } = parseExplicitBracketTag(inner);
                if (label) {
                    return (
                        <span key={idx} className={cn('poe-inline-badge', tagClass)}>
                            {label}
                        </span>
                    );
                }
            }
        }
        if (/^[（(].+[）)]$/.test(part)) {
            const tagClass = getSemanticTagClass(part);
            if (tagClass) {
                const inner = part.slice(1, -1);
                return (
                    <span key={idx} className={cn('poe-inline-badge', tagClass)}>
                        {inner}
                    </span>
                );
            }
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

// ============================================================
// Toast
// ============================================================
const Toast = ({ message, visible }) => (
    <AnimatePresence>
        {visible && (
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                className="poe-toast fixed bottom-5 left-1/2 -translate-x-1/2 px-4 py-2 rounded-[4px] text-xs font-medium z-[70] flex items-center gap-2 whitespace-nowrap max-w-[90vw] truncate pointer-events-none"
            >
                <span className="poe-toast-dot shrink-0">◆</span>
                <span className="truncate">{message}</span>
            </motion.div>
        )}
    </AnimatePresence>
);

// ============================================================
// 確認對話框 Modal (取代原生 window.confirm)
// ============================================================
const ConfirmModal = ({ title, message, confirmLabel = '確認', onConfirm, onClose }) => {
    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="poe-modal-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm"
        >
            <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="poe-modal w-full max-w-xs rounded-[6px] border overflow-hidden"
            >
                <div className="poe-modal-header px-4 py-3.5 flex items-center gap-2.5 border-b">
                    <div className="poe-modal-icon w-7 h-7 rounded-[4px] flex items-center justify-center shrink-0">
                        <AlertTriangle size={15} />
                    </div>
                    <span className="text-sm font-bold">{title}</span>
                </div>
                <div className="poe-modal-body px-4 py-3.5 text-xs leading-relaxed">
                    {message}
                </div>
                <div className="poe-modal-footer px-4 py-3 flex items-center justify-end gap-2 border-t">
                    <button onClick={onClose} className="poe-modal-secondary-btn px-3.5 py-1.5 text-xs rounded-[4px] border">
                        取消
                    </button>
                    <button onClick={onConfirm} className="poe-danger-btn px-4 py-1.5 text-xs font-medium rounded-[4px]">
                        {confirmLabel}
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ============================================================
// Vendor 正規表示式視窗 (預設繁體中文開荒常用清單)
// ============================================================
const DEFAULT_REGEXES = [
    { id: 1, name: '跑速鞋', regex: '移動速度' },
    { id: 2, name: 'PoE2 +技能等級', regex: '技能的等級' },
    { id: 3, name: 'PoE2 精魂裝', regex: '精魂' },
    { id: 4, name: '生命與抗性', regex: '最大生命|抗性' },
    { id: 5, name: 'PoE2 回收材料 (品質)', regex: '品質' },
    { id: 6, name: 'PoE1 跑速＋三色連', regex: '移動速度|r-g-b|r-b-g|g-r-b|g-b-r|b-r-g|b-g-r' },
    { id: 7, name: 'PoE1 4連裝備', regex: '(\\w-){3}\\w' },
    { id: 8, name: '法系武器 (法傷/施速/+技能)', regex: '技能寶石等級|法術傷害|施放速度' },
    { id: 9, name: '物理武器 (物傷/攻速)', regex: '物理傷害|攻擊速度' }
];

const isUntouchedLegacyRegexes = (list) => (
    Array.isArray(list) &&
    list.length === 2 &&
    list[0]?.name === '3連色 (紅綠藍)' &&
    list[1]?.name === '跑速鞋 (10%以上)'
);

const RegexModal = ({ regexes, setRegexes, onClose, toast, hotkeyLabel }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const handleCopy = (r) => {
        if (!r.regex) return;
        navigator.clipboard.writeText(r.regex).then(() => {
            setCopiedId(r.id);
            toast(`已複製：${r.name}`);
            setTimeout(() => onClose(), 220);
        });
    };

    const handleAdd = () => setRegexes([...regexes, { id: Date.now(), name: '新標籤', regex: '' }]);
    const handleUpdate = (id, k, v) => setRegexes(regexes.map(r => r.id === id ? { ...r, [k]: v } : r));
    const handleRemove = (id) => setRegexes(regexes.filter(r => r.id !== id));
    const handleResetDefaults = () => {
        setRegexes(DEFAULT_REGEXES.map(r => ({ ...r })));
        toast('已還原預設正規表示式');
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="poe-modal-backdrop fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 backdrop-blur-sm"
        >
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 16 }}
                onClick={(e) => e.stopPropagation()}
                className="poe-modal w-full max-w-sm max-h-[82vh] rounded-[6px] border flex flex-col overflow-hidden"
            >
                {/* 標題 */}
                <div className="poe-modal-header px-5 py-3.5 flex items-center justify-between border-b shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="poe-modal-icon w-8 h-8 rounded-[4px] flex items-center justify-center">
                            <Search size={16} />
                        </div>
                        <div>
                            <span className="text-sm font-bold block">正規表示式</span>
                            <p className="poe-modal-subtitle text-[10px] font-medium">點擊標籤即可自動複製字串</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="poe-modal-close p-1.5 rounded-[4px] transition-colors" title="關閉 (Esc)"><X size={17} /></button>
                </div>

                {/* 列表 */}
                <div className="poe-modal-body flex-1 overflow-y-auto px-4 py-3 space-y-2 custom-scrollbar">
                    {regexes.length === 0 && (
                        <div className="poe-modal-empty text-center py-8 text-xs">目前沒有設定任何正規表示式</div>
                    )}
                    {regexes.map(r => (
                        <div key={r.id} className="poe-modal-list-card flex items-center gap-2 p-2 rounded-[4px] border transition-all">
                            {isEditing ? (
                                <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                                    <input value={r.name} onChange={e => handleUpdate(r.id, 'name', e.target.value)} placeholder="標籤名稱" className="poe-modal-input text-xs px-2.5 py-1.5 rounded-[4px] focus:outline-none focus:ring-1" />
                                    <input value={r.regex} onChange={e => handleUpdate(r.id, 'regex', e.target.value)} placeholder="正規表示式字串" className="poe-modal-input text-[10px] font-mono px-2.5 py-1.5 rounded-[4px] focus:outline-none focus:ring-1" />
                                </div>
                            ) : (
                                <button onClick={() => handleCopy(r)} className="flex-1 flex items-center justify-between gap-2 text-left px-2 py-1.5 rounded-[4px] transition-colors group min-w-0">
                                    <div className="min-w-0 flex-1">
                                        <span className="text-xs font-bold block truncate">{r.name}</span>
                                        <span className="poe-modal-subtitle text-[10px] font-mono block truncate mt-0.5">{r.regex || '(空字串)'}</span>
                                    </div>
                                    {copiedId === r.id
                                        ? <Check size={14} className="poe-gold-accent shrink-0" />
                                        : <Copy size={13} className="opacity-45 group-hover:opacity-100 transition-opacity shrink-0" />
                                    }
                                </button>
                            )}
                            {isEditing && (
                                <button onClick={() => handleRemove(r.id)} className="p-2 poe-icon-danger rounded-[4px] transition-colors shrink-0" title="刪除"><Trash2 size={14} /></button>
                            )}
                        </div>
                    ))}
                    {isEditing && (
                        <button onClick={handleAdd} className="poe-modal-add-btn w-full py-2 flex items-center justify-center gap-1.5 text-xs font-medium rounded-[4px] border border-dashed transition-colors">
                            <Plus size={14} /> 新增正規表示式
                        </button>
                    )}
                </div>

                {/* 底部 */}
                <div className="poe-modal-footer px-5 py-3 flex items-center justify-between gap-2 border-t shrink-0 select-none">
                    <div className="flex items-center gap-2">
                        <button onClick={() => setIsEditing(!isEditing)} className={cn("poe-modal-secondary-btn flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-[4px] transition-colors border", isEditing ? "poe-modal-secondary-btn-active" : "")}>
                            {isEditing ? <Check size={14} /> : <FileEdit size={14} />} {isEditing ? '完成編輯' : '編輯列表'}
                        </button>
                        {isEditing && (
                            <button onClick={handleResetDefaults} className="poe-modal-secondary-btn flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-[4px] transition-colors border" title="載入繁體中文開荒預設清單">
                                <Undo2 size={13} /> 還原預設
                            </button>
                        )}
                    </div>
                    {!isEditing && (
                        <div className="poe-modal-kbd flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold">
                            <kbd>{hotkeyLabel || 'F8'}</kbd> 快捷鍵
                        </div>
                    )}
                </div>
            </motion.div>
        </motion.div>
    );
};

// 快捷圖片視窗已重構至獨立組件

const stripTaskMarker = (line) => {
    const match = line.match(/^(\s*)(?:[-*+●•]|\d+[.)])\s+(?:\[[ xX]\]\s*)?(.*)$/);
    if (!match) return line.trimEnd();

    const indent = match[1].length > 0 ? '  ' : '';
    return `${indent}● ${match[2].trim()}`;
};

const markdownToGuide = (text) => {
    const guide = {};
    let currentTitle = '';
    let currentTasks = [];
    let inFence = false;

    const commitChapter = () => {
        if (!currentTitle) return;
        const tasks = currentTasks.map(task => task.trimEnd()).filter(Boolean);
        if (tasks.length > 0) guide[currentTitle] = tasks;
    };

    text.replace(/\r\n/g, '\n').split('\n').forEach((rawLine) => {
        const line = rawLine.trimEnd();
        if (/^\s*```/.test(line) || /^\s*~~~/.test(line)) {
            inFence = !inFence;
            return;
        }
        if (inFence) return;

        const heading = line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
        if (heading) {
            commitChapter();
            currentTitle = heading[1].trim();
            currentTasks = [];
            return;
        }

        if (!line.trim()) return;

        if (!currentTitle) currentTitle = '劇情攻略';
        currentTasks.push(stripTaskMarker(line));
    });

    commitChapter();
    return guide;
};

const guideToMarkdown = (guide) => {
    return Object.entries(guide).map(([chapter, tasks]) => {
        return `## ${chapter}\n${tasks.join('\n')}`;
    }).join('\n\n');
};

const GuideEditor = ({ guideData, guideMeta, onSave, onClose, onReset }) => {
    const [text, setText] = useState(guideToMarkdown(guideData));
    const [error, setError] = useState('');
    const guideFileInputRef = useRef(null);
    const textareaRef = useRef(null);

    const insertTagSnippet = (snippet, selectStartOffset, selectEndOffset) => {
        const el = textareaRef.current;
        if (!el) {
            setText((prev) => `${prev}${snippet}`);
            return;
        }
        const start = el.selectionStart ?? text.length;
        const end = el.selectionEnd ?? text.length;
        const selected = text.slice(start, end);
        const inserted = selected
            ? snippet.slice(0, selectStartOffset) + selected + snippet.slice(selectEndOffset)
            : snippet;
        const next = text.slice(0, start) + inserted + text.slice(end);
        setText(next);
        setError('');
        requestAnimationFrame(() => {
            el.focus();
            if (selected) {
                const caret = start + inserted.length;
                el.setSelectionRange(caret, caret);
            } else {
                el.setSelectionRange(start + selectStartOffset, start + selectEndOffset);
            }
        });
    };

    useEffect(() => {
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    const liveStats = useMemo(() => {
        const parsed = markdownToGuide(text);
        const chapters = Object.keys(parsed).length;
        const tasks = Object.values(parsed).flat().length;
        return { chapters, tasks };
    }, [text]);

    const importMarkdownText = (markdown) => {
        const parsed = markdownToGuide(markdown);
        if (Object.keys(parsed).length === 0) {
            setError('無法讀取 Markdown：至少需要一個標題與任務內容');
            return;
        }
        setText(guideToMarkdown(parsed));
        setError('');
    };

    const handleImportMarkdown = async () => {
        if (isElectron) {
            const result = await window.electronAPI.selectGuideMarkdown();
            if (result?.content) importMarkdownText(result.content);
            return;
        }
        guideFileInputRef.current?.click();
    };

    const handleBrowserMarkdown = async (event) => {
        const file = event.target.files?.[0];
        if (file) importMarkdownText(await file.text());
        event.target.value = '';
    };

    const handleExportMarkdown = async () => {
        const filename = `${guideMeta?.id || 'poe-guide'}.md`;
        if (isElectron) {
            const result = await window.electronAPI.saveGuideMarkdown({ filename, content: text });
            if (result?.canceled === false) setError('');
            return;
        }

        const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleSave = () => {
        try {
            const parsed = markdownToGuide(text);
            const keys = Object.keys(parsed);
            if (keys.length === 0) { setError('至少需要一個章節'); return; }
            onSave(parsed);
        } catch (e) { setError('格式錯誤，請檢查'); }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="poe-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 backdrop-blur-sm"
        >
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 16 }}
                onClick={(e) => e.stopPropagation()}
                className="poe-modal w-full h-full max-w-2xl max-h-[90vh] rounded-[6px] border flex flex-col overflow-hidden"
            >
                {/* 編輯器標題 */}
                <div className="poe-modal-header px-4 py-3.5 flex items-center justify-between border-b shrink-0">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="poe-modal-icon w-8 h-8 rounded-[4px] flex items-center justify-center shrink-0">
                            <FileEdit size={16} />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold truncate">編輯 {guideMeta?.name || '攻略'}</span>
                                <span className="poe-modal-kbd text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0">
                                    {liveStats.chapters} 章 · {liveStats.tasks} 項
                                </span>
                            </div>
                            <p className="poe-modal-subtitle text-[10px] font-medium truncate">支援 .md 匯入/匯出，只會修改目前選取的攻略</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="poe-modal-close p-1.5 rounded-[4px] transition-colors shrink-0" title="關閉 (Esc)"><X size={17} /></button>
                </div>

                {/* 格式說明與快速插入標籤 */}
                <div className="poe-modal-tips px-4 py-2.5 text-[11px] shrink-0 border-b space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 leading-relaxed">
                        <span className="poe-tips-tag font-bold px-1.5 py-0.5 text-[9px] shrink-0">語法</span>
                        <span>
                            <code className="px-1 rounded font-mono opacity-90">## 章節</code> ·{' '}
                            <code className="px-1 rounded font-mono opacity-90">- 任務</code>（開頭縮排＝子任務）·{' '}
                            <code className="px-1 rounded font-mono opacity-90">[任意文字]</code> 或 <code className="px-1 rounded font-mono opacity-90">【任意文字】</code> 會顯示為標籤
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] opacity-80 shrink-0">點擊插入標籤：</span>
                        <button type="button" onClick={() => insertTagSnippet('[金:重點]', 3, 5)} className="poe-inline-badge poe-tag-passive cursor-pointer hover:brightness-110" title="插入古銅金標籤（也可直接寫 [文字]）">[金:重點]</button>
                        <button type="button" onClick={() => insertTagSnippet('[青:精魂]', 3, 5)} className="poe-inline-badge poe-tag-spirit cursor-pointer hover:brightness-110" title="插入寶石青標籤">[青:精魂]</button>
                        <button type="button" onClick={() => insertTagSnippet('[藍:抗性]', 3, 5)} className="poe-inline-badge poe-tag-resist cursor-pointer hover:brightness-110" title="插入魔法藍標籤">[藍:抗性]</button>
                        <button type="button" onClick={() => insertTagSnippet('[紅:注意]', 3, 5)} className="poe-inline-badge poe-tag-trial cursor-pointer hover:brightness-110" title="插入瓦爾紅標籤">[紅:注意]</button>
                    </div>
                </div>

                {/* 編輯區 */}
                <div className="flex-1 overflow-hidden relative flex flex-col">
                    <input ref={guideFileInputRef} type="file" accept=".md,.markdown,text/markdown,text/plain" className="hidden" onChange={handleBrowserMarkdown} />
                    <textarea
                        ref={textareaRef}
                        value={text} onChange={e => { setText(e.target.value); setError(''); }}
                        className="poe-modal-textarea w-full flex-1 px-4 py-3.5 text-[13px] font-mono resize-none outline-none leading-relaxed custom-scrollbar"
                        placeholder="## 第一章：獅眼守望&#10;● 任務內容一&#10;● 任務內容二"
                        spellCheck={false}
                        autoFocus
                    />
                </div>

                {/* 錯誤提示 */}
                {error && <div className="poe-modal-error px-4 py-2 text-xs font-medium shrink-0">{error}</div>}

                {/* 底部按鈕 */}
                <div className="poe-modal-footer px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-t shrink-0">
                    <div className="flex gap-1.5">
                        <button onClick={onReset}
                            className="poe-modal-secondary-btn flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-[4px] transition-all active:scale-95 border" title="還原為預設攻略">
                            <Undo2 size={13} /><span>還原</span>
                        </button>
                        <button onClick={handleImportMarkdown}
                            className="poe-modal-secondary-btn flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-[4px] transition-all active:scale-95 border">
                            <Upload size={13} /><span>匯入 .md</span>
                        </button>
                        <button onClick={handleExportMarkdown}
                            className="poe-modal-secondary-btn flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-[4px] transition-all active:scale-95 border">
                            <Download size={13} /><span>匯出 .md</span>
                        </button>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={onClose}
                            className="poe-modal-secondary-btn px-4 py-1.5 text-xs rounded-[4px] transition-all border">取消</button>
                        <button onClick={handleSave}
                            className="poe-primary-btn flex items-center gap-1.5 px-5 py-1.5 text-xs font-medium rounded-[4px] transition-all active:scale-95">
                            <Save size={13} /><span>儲存攻略</span>
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
};


// ============================================================
// 快捷鍵設定 Modal
// ============================================================
const HOTKEY_LABELS = {
    toggle: '隱藏/顯示',
    cheatsheet: '天賦圖',
    regex: '正規表示式',
    timer: '計時器 開始/暫停',
    prevAct: '上一章',
    nextAct: '下一章',
};

const HotkeySettingsModal = ({ hotkeys, onSave, onClose }) => {
    const [draft, setDraft] = useState({ ...hotkeys });
    const [recording, setRecording] = useState(null);

    useEffect(() => {
        const onEsc = (e) => {
            if (e.key === 'Escape' && !recording) onClose();
        };
        window.addEventListener('keydown', onEsc);
        return () => window.removeEventListener('keydown', onEsc);
    }, [recording, onClose]);

    useEffect(() => {
        if (!recording) return;
        const handler = (e) => {
            if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;

            e.preventDefault();
            e.stopPropagation();

            if (e.key === 'Escape') {
                setRecording(null);
                return;
            }

            const modifiers = [];
            if (e.ctrlKey || e.metaKey) modifiers.push('CmdOrCtrl');
            if (e.altKey) modifiers.push('Alt');
            if (e.shiftKey) modifiers.push('Shift');

            let key = e.key;
            if (key === ' ') key = 'Space';
            else if (key.length === 1) key = key.toUpperCase();

            const accelerator = [...modifiers, key].join('+');

            setDraft(prev => ({ ...prev, [recording]: accelerator }));
            setRecording(null);
        };
        window.addEventListener('keydown', handler, true);
        return () => window.removeEventListener('keydown', handler, true);
    }, [recording]);

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="poe-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm"
        >
            <motion.div initial={{ scale: 0.95, opacity: 0, y: 16 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 16 }}
                onClick={(e) => e.stopPropagation()}
                className="poe-modal w-full max-w-xs rounded-[6px] border flex flex-col overflow-hidden"
            >
                {/* 標題 */}
                <div className="poe-modal-header px-5 py-3.5 flex items-center justify-between border-b shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="poe-modal-icon w-8 h-8 rounded-[4px] flex items-center justify-center">
                            <Keyboard size={16} />
                        </div>
                        <div>
                            <span className="text-sm font-bold block">自定義快捷鍵</span>
                            <p className="poe-modal-subtitle text-[10px] font-medium">點擊「錄入」後按下按鍵，Esc 可取消</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="poe-modal-close p-1.5 rounded-[4px] transition-colors" title="關閉 (Esc)"><X size={17} /></button>
                </div>

                {/* 快捷鍵列表 */}
                <div className="poe-modal-body px-4 py-3 space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {Object.entries(HOTKEY_LABELS).map(([key, label]) => (
                        <div key={key} className="poe-modal-list-card flex items-center justify-between gap-2 px-3 py-2.5 rounded-[4px] border">
                            <span className="text-xs font-bold truncate">{label}</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                                <kbd className={cn("text-[11px] px-2 py-1 rounded-[4px] font-mono font-bold min-w-[44px] text-center",
                                    recording === key
                                        ? "poe-recording-kbd animate-pulse"
                                        : draft[key]
                                            ? "poe-modal-kbd"
                                            : "poe-modal-empty text-[10px] font-sans font-normal px-1.5"
                                )}>
                                    {recording === key ? '請按鍵...' : (draft[key] || '未設定')}
                                </kbd>
                                <button onClick={() => setRecording(recording === key ? null : key)}
                                    className={cn("poe-modal-record-btn text-[10px] px-2 py-1 rounded-[4px] font-medium transition-all active:scale-95",
                                        recording === key ? "poe-modal-record-btn-active" : ""
                                    )}>
                                    {recording === key ? '取消' : '錄入'}
                                </button>
                                <button onClick={() => setDraft(prev => ({ ...prev, [key]: '' }))}
                                    disabled={!draft[key]}
                                    className="p-1.5 rounded-[4px] transition-colors active:scale-90 opacity-60 hover:opacity-100 poe-icon-danger disabled:opacity-15 disabled:pointer-events-none" title="清除快捷鍵">
                                    <Eraser size={13} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* 底部 */}
                <div className="poe-modal-footer px-5 py-3 flex items-center justify-end gap-2.5 border-t shrink-0">
                    <button onClick={onClose} className="poe-modal-secondary-btn px-4 py-1.5 text-xs rounded-[4px] transition-all border">取消</button>
                    <button onClick={() => onSave(draft)} className="poe-primary-btn flex items-center gap-1.5 px-5 py-1.5 text-xs font-medium rounded-[4px] transition-all active:scale-95">
                        <Save size={13} /><span>儲存</span>
                    </button>
                </div>
            </motion.div>
        </motion.div>
    );
};

// ============================================================
// 主應用
// ============================================================
const TASK_FONT_FAMILY = '"Heiti TC", "LiHei Pro", "PingFang TC", "Microsoft JhengHei", sans-serif';
const MIN_UI_FONT_SIZE = 9;
const MAX_UI_FONT_SIZE = 20;
const FONT_SIZE_OPTIONS = [10, 11, 12, 13, 14, 16, 18, 20];

const App = () => {
    const saved = migrateLegacyConfig(loadConfig());
    const [guideLibrary, setGuideLibrary] = useState(() => loadGuideLibrary());
    const migratedLegacyToPoe1 = guideLibrary.poe1?.customEdited && guideLibrary.poe1?.description?.includes('舊版');
    const initialGuideId = saved?.activeGuideId && guideLibrary[saved.activeGuideId] ? saved.activeGuideId : (migratedLegacyToPoe1 ? 'poe1' : 'poe2');
    const legacyGuideId = saved?.activeGuideId || 'poe1';
    const [activeGuideId, setActiveGuideId] = useState(initialGuideId);
    const [actIdxByGuide, setActIdxByGuide] = useState(saved?.actIdxByGuide ?? { [legacyGuideId]: saved?.last_act ?? 0 });
    const [actIdx, setActIdx] = useState(actIdxByGuide[initialGuideId] ?? (saved?.activeGuideId ? saved?.last_act ?? 0 : 0));
    const [checkedByGuide, setCheckedByGuide] = useState(saved?.checkedByGuide ?? { [legacyGuideId]: saved?.checked ?? {} });
    const [elapsedMs, setElapsedMs] = useState(saved?.time ?? 0);
    const [isRunning, setIsRunning] = useState(false);
    const [opacity, setOpacity] = useState(saved?.alpha ?? 1);
    const [dark, setDark] = useState(saved?.dark ?? true);
    const initialFontSize = saved?.fontSize ?? 13;
    const [fontSize, setFontSize] = useState(initialFontSize);
    // 多張快捷圖片 (從舊的單張格式自動遷移)
    const [cheatsheets, setCheatsheets] = useState(() => {
        if (saved?.cheatsheets && Array.isArray(saved.cheatsheets)) return saved.cheatsheets;
        if (saved?.cheatsheet) return [saved.cheatsheet];
        return [];
    });
    const [regexes, setRegexes] = useState(() => (
        saved?.regexes && !isUntouchedLegacyRegexes(saved.regexes)
            ? saved.regexes
            : DEFAULT_REGEXES.map(r => ({ ...r }))
    ));
    const [showRegex, setShowRegex] = useState(false);
    const [showCheatsheet, setShowCheatsheet] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
    const [showChapterMenu, setShowChapterMenu] = useState(false);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [showEditor, setShowEditor] = useState(false);
    const [showHotkeySettings, setShowHotkeySettings] = useState(false);
    const [toastMsg, setToastMsg] = useState('');
    const [toastVisible, setToastVisible] = useState(false);
    const toastTimerRef = useRef(null);
    const chapterMenuRef = useRef(null);
    // 隱藏計時器 & 任務攻略 & 已完成篩選
    const [showTimer, setShowTimer] = useState(saved?.showTimer ?? false);
    const [showGuide, setShowGuide] = useState(saved?.showGuide ?? true);
    const [hideCompleted, setHideCompleted] = useState(saved?.hideCompleted ?? false);
    // 快捷鍵
    const [hotkeys, setHotkeys] = useState({ toggle: 'F10', cheatsheet: 'F9', regex: 'F8', timer: '', prevAct: '', nextAct: '' });

    // --- 更新狀態 ---
    const [updateStatus, setUpdateStatus] = useState(null); // 'available' | 'downloading' | 'downloaded' | 'error'
    const [updateVersion, setUpdateVersion] = useState('');
    const [updateProgress, setUpdateProgress] = useState(0);

    const activeGuide = guideLibrary[activeGuideId] || BUILT_IN_GUIDES.poe2;
    const guideData = activeGuide.guide || {};
    const checkedTasks = checkedByGuide[activeGuideId] || {};
    const guideOptions = Object.values(guideLibrary);
    const acts = Object.keys(guideData);
    const safeActIdx = actIdx < acts.length ? actIdx : 0;
    const currentAct = acts[safeActIdx];
    const startTimeRef = useRef(Date.now() - elapsedMs);

    // --- 初始化載入快捷鍵 ---
    useEffect(() => {
        if (!isElectron) return;
        window.electronAPI.getHotkeys().then(hk => { if (hk) setHotkeys(hk); });
    }, []);

    useEffect(() => {
        document.documentElement.style.setProperty('--poe-ui-scale', String(fontSize / 13));
        return () => document.documentElement.style.removeProperty('--poe-ui-scale');
    }, [fontSize]);

    // --- 計時器 ---
    useEffect(() => {
        let raf;
        const tick = () => { setElapsedMs(Date.now() - startTimeRef.current); raf = requestAnimationFrame(tick); };
        if (isRunning) { startTimeRef.current = Date.now() - elapsedMs; raf = requestAnimationFrame(tick); }
        return () => cancelAnimationFrame(raf);
    }, [isRunning]);

    // --- 天賦圖快捷鍵 ---
    useEffect(() => {
        if (!isElectron) return;
        const toggle = async () => {
            const isOpen = await window.electronAPI.isViewerOpen('cheatsheet');
            if (isOpen) {
                window.electronAPI.closeViewer('cheatsheet');
            } else {
                window.electronAPI.openViewer({ id: 'cheatsheet', title: '天賦圖', images: cheatsheets, hotkeyLabel: hotkeys.cheatsheet });
            }
        };
        window.electronAPI.onToggleCheatsheet(toggle);
        return () => window.electronAPI.offToggleCheatsheet();
    }, [cheatsheets, hotkeys.cheatsheet]);

    // --- 接收獨立圖片視窗的圖片異動（貼上 / 拖曳 / 改名 / 刪除 / 排序） ---
    useEffect(() => {
        if (!isElectron || !window.electronAPI.onViewerImagesChanged) return;
        window.electronAPI.onViewerImagesChanged(({ id, images }) => {
            if (id === 'cheatsheet') {
                setCheatsheets(Array.isArray(images) ? images : []);
            }
        });
        return () => window.electronAPI.offViewerImagesChanged?.();
    }, []);

    // --- 同步資料給已開啟的子視窗 ---
    useEffect(() => {
        if (isElectron) {
            window.electronAPI.isViewerOpen('cheatsheet').then(isOpen => {
                if (isOpen) window.electronAPI.updateViewerData('cheatsheet', { images: cheatsheets, hotkeyLabel: hotkeys.cheatsheet });
            });
        }
    }, [cheatsheets, hotkeys.cheatsheet]);

    // --- Regex 快捷鍵 ---
    useEffect(() => {
        if (!isElectron) return;
        const toggleRegex = () => setShowRegex(prev => !prev);
        window.electronAPI.onToggleRegex(toggleRegex);
        return () => window.electronAPI.offToggleRegex();
    }, []);

    // --- 計時器、章節快捷鍵 ---
    useEffect(() => {
        if (!isElectron) return;
        const toggleTimer = () => setIsRunning(v => !v);
        window.electronAPI.onToggleTimer(toggleTimer);
        return () => window.electronAPI.offToggleTimer();
    }, []);

    const nextAct = useCallback(() => setActIdx(i => (i + 1) % acts.length), [acts.length]);
    const prevAct = useCallback(() => setActIdx(i => (i - 1 + acts.length) % acts.length), [acts.length]);

    useEffect(() => {
        if (!isElectron) return;
        window.electronAPI.onPrevAct(prevAct);
        window.electronAPI.onNextAct(nextAct);
        return () => {
            window.electronAPI.offPrevAct();
            window.electronAPI.offNextAct();
        };
    }, [prevAct, nextAct]);

    // --- 監聽快捷鍵變更事件 ---
    useEffect(() => {
        if (!isElectron) return;
        window.electronAPI.onHotkeysChanged(hk => setHotkeys(hk));
        return () => window.electronAPI.offHotkeysChanged();
    }, []);

    // --- 監聽更新事件 ---
    useEffect(() => {
        if (!isElectron) return;

        window.electronAPI.onUpdateAvailable((version) => {
            setUpdateStatus('available');
            setUpdateVersion(version);
            toast(`發現新版本 v${version}，正在背景下載...`);
        });

        window.electronAPI.onUpdateNotAvailable?.((version) => {
            setUpdateStatus(null);
            toast(`目前已是最新版本 (v${version})`);
        });

        window.electronAPI.onUpdateProgress((percent) => {
            setUpdateStatus('downloading');
            setUpdateProgress(percent);
        });

        window.electronAPI.onUpdateDownloaded((version) => {
            setUpdateStatus('downloaded');
            setUpdateVersion(version);
            setUpdateProgress(100);
            toast(`新版本 v${version} 已下載完成！`);
        });

        window.electronAPI.onUpdateError((msg) => {
            setUpdateStatus('error');
            setTimeout(() => setUpdateStatus(null), 5000);
            toast(`更新失敗: ${msg}`);
        });

        return () => window.electronAPI.offUpdateEvents();
    }, []);

    const fmt = (ms) => {
        const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    // --- 持久化 ---
    const persist = useCallback(() => {
        saveConfig({
            activeGuideId,
            last_act: safeActIdx,
            actIdxByGuide: { ...actIdxByGuide, [activeGuideId]: safeActIdx },
            checkedByGuide,
            checked: checkedTasks,
            time: elapsedMs,
            alpha: opacity,
            dark,
            fontSize,
            cheatsheets,
            regexes,
            showTimer,
            showGuide,
            hideCompleted
        });
        saveGuideLibrary(guideLibrary);

        // 請求清理未使用的圖片檔案
        if (isElectron) {
            const activeUrls = new Set();
            cheatsheets.forEach(item => {
                const url = typeof item === 'string' ? item : item?.src;
                if (url) activeUrls.add(url);
            });
            window.electronAPI.cleanupImages(Array.from(activeUrls));
        }
    }, [activeGuideId, safeActIdx, actIdxByGuide, checkedByGuide, checkedTasks, elapsedMs, opacity, dark, fontSize, cheatsheets, regexes, showTimer, showGuide, hideCompleted, guideLibrary]);
    useEffect(() => { persist(); }, [activeGuideId, safeActIdx, checkedByGuide, opacity, dark, fontSize, cheatsheets, regexes, showTimer, showGuide, hideCompleted, guideLibrary]);
    useEffect(() => { if (!isRunning) { persist(); return; } const id = setInterval(persist, 5000); return () => clearInterval(id); }, [isRunning, persist]);

    // 點擊外部或 Esc 關閉章節選單
    useEffect(() => {
        if (!showChapterMenu) return;
        const onPointerDown = (e) => {
            if (chapterMenuRef.current && !chapterMenuRef.current.contains(e.target)) {
                setShowChapterMenu(false);
            }
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setShowChapterMenu(false);
        };
        window.addEventListener('mousedown', onPointerDown);
        window.addEventListener('keydown', onKey);
        return () => {
            window.removeEventListener('mousedown', onPointerDown);
            window.removeEventListener('keydown', onKey);
        };
    }, [showChapterMenu]);

    const openCheatsheetViewer = async () => {
        if (isElectron) {
            const isOpen = await window.electronAPI.isViewerOpen('cheatsheet');
            if (isOpen) {
                window.electronAPI.closeViewer('cheatsheet');
            } else {
                window.electronAPI.openViewer({ id: 'cheatsheet', title: '天賦圖', images: cheatsheets, hotkeyLabel: hotkeys.cheatsheet });
            }
        } else {
            setShowCheatsheet(v => !v);
        }
    };

    const handleOpacity = (val) => { setOpacity(val); if (isElectron) window.electronAPI.setOpacity(val); };
    const handleFontSize = (value) => {
        const next = Math.min(MAX_UI_FONT_SIZE, Math.max(MIN_UI_FONT_SIZE, Math.round(Number.isFinite(value) ? value : fontSize)));
        setFontSize(next);
    };
    const setActiveCheckedTasks = (updater) => {
        setCheckedByGuide(prev => {
            const current = prev[activeGuideId] || {};
            const next = typeof updater === 'function' ? updater(current) : updater;
            return { ...prev, [activeGuideId]: next };
        });
    };
    const toggleTask = (task) => { const k = `${currentAct}_${task}`; setActiveCheckedTasks(p => ({ ...p, [k]: !p[k] })); };

    const switchGuide = (guideId) => {
        if (!guideLibrary[guideId] || guideId === activeGuideId) return;
        setActIdxByGuide(prev => ({ ...prev, [activeGuideId]: safeActIdx }));
        setActiveGuideId(guideId);
        setActIdx(actIdxByGuide[guideId] ?? 0);
        toast(`已切換到 ${guideLibrary[guideId].name}`);
    };

    const resetAll = () => {
        setShowResetConfirm(true);
    };

    const confirmResetAll = () => {
        setShowResetConfirm(false);
        setShowSettings(false);
        setActiveCheckedTasks({}); setElapsedMs(0); setIsRunning(false); setActIdx(0);
        setActIdxByGuide(prev => ({ ...prev, [activeGuideId]: 0 }));
        startTimeRef.current = Date.now();
        saveConfig({ activeGuideId, last_act: 0, actIdxByGuide: { ...actIdxByGuide, [activeGuideId]: 0 }, checkedByGuide: { ...checkedByGuide, [activeGuideId]: {} }, checked: {}, time: 0, alpha: opacity, dark, fontSize, cheatsheets, regexes, showTimer, showGuide, hideCompleted });
        toast('進度與計時已重置');
    };

    const toast = useCallback((msg) => {
        setToastMsg(msg);
        setToastVisible(true);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToastVisible(false), 2400);
    }, []);

    // --- 攻略儲存 ---
    const handleGuideSave = (newGuide) => {
        setGuideLibrary(prev => ({ ...prev, [activeGuideId]: { ...prev[activeGuideId], guide: newGuide, customEdited: true } }));
        setActIdx(0); setActiveCheckedTasks({});
        setActIdxByGuide(prev => ({ ...prev, [activeGuideId]: 0 }));
        setShowEditor(false);
        toast(`${activeGuide.name} 已更新`);
    };
    const handleGuideReset = () => {
        const resetGuideId = BUILT_IN_GUIDES[activeGuideId] ? activeGuideId : 'poe2';
        setGuideLibrary(prev => {
            const next = { ...prev };
            if (BUILT_IN_GUIDES[activeGuideId]) {
                next[activeGuideId] = cloneGuideLibrary(BUILT_IN_GUIDES)[activeGuideId];
            } else {
                delete next[activeGuideId];
            }
            saveGuideLibrary(next);
            return next;
        });
        if (resetGuideId !== activeGuideId) setActiveGuideId(resetGuideId);
        localStorage.removeItem(GUIDE_KEY);
        setActIdx(0); setActiveCheckedTasks({});
        setActIdxByGuide(prev => ({ ...prev, [resetGuideId]: 0 }));
        setShowEditor(false);
        toast('已還原此攻略預設內容');
    };

    // --- 進度 ---
    const totalTasks = Object.values(guideData).flat().length;
    const completedTasks = Object.values(checkedTasks).filter(Boolean).length;
    const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const currentTasks = guideData[currentAct] || [];
    const currentCompleted = currentTasks.filter(t => checkedTasks[`${currentAct}_${t}`]).length;
    const currentPercent = currentTasks.length > 0 ? Math.round((currentCompleted / currentTasks.length) * 100) : 0;
    const firstOpenIndex = currentTasks.findIndex(t => !checkedTasks[`${currentAct}_${t}`]);
    const isChapterComplete = currentTasks.length > 0 && currentCompleted === currentTasks.length;
    const hasNextAct = safeActIdx < acts.length - 1;
    const nextActName = hasNextAct ? acts[safeActIdx + 1] : null;

    // --- 主題色 ---
    const bg = dark ? 'poe-bg-dark' : 'poe-bg-parchment';
    const cardBg = dark ? 'poe-panel' : 'poe-panel poe-panel-light';
    const textPrimary = dark ? 'poe-text-primary' : 'poe-text-ink';
    const textSecondary = dark ? 'poe-text-secondary' : 'poe-text-muted';
    const border = 'poe-border';

    return (
        <div className={cn("poe-shell flex flex-col h-full font-sans overflow-hidden rounded-[6px] relative", bg, textPrimary, dark ? 'poe-mode-dark' : 'poe-mode-light')}>

            {/* ===== 標題列 ===== */}
            <header className={cn("poe-titlebar px-2.5 py-2 flex items-center justify-between gap-2 z-20 select-none shrink-0 border-b", cardBg, border)}
                style={{ WebkitAppRegion: 'drag' }}>
                <div className="flex items-center gap-2 min-w-0">
                    <div className="poe-sigil w-6 h-6 rounded-[4px] flex items-center justify-center text-white shrink-0">
                        <Sword size={12} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-xs font-bold leading-tight flex items-center gap-1.5 truncate">
                            <span className="truncate">{activeGuide.name}</span>
                            <span className="opacity-50 font-normal font-sans text-[9px] shrink-0">v{APP_VERSION}</span>
                            {updateStatus === 'downloaded' && (
                                <button
                                    onClick={() => window.electronAPI?.installUpdate?.()}
                                    style={{ WebkitAppRegion: 'no-drag' }}
                                    title="點擊立即重新啟動並安裝更新"
                                    className="poe-update-badge px-1 rounded-[4px] text-[8px] animate-pulse shrink-0 cursor-pointer"
                                >
                                    UPDATE
                                </button>
                            )}
                        </h1>
                        <p className={cn("text-[9px] font-medium truncate flex items-center gap-1.5", textSecondary)}>
                            {updateStatus === 'downloading'
                                ? `正在下載更新: ${Math.round(updateProgress)}%`
                                : (
                                    <>
                                        <span className="font-mono tabular-nums">{completedTasks}/{totalTasks} ({progressPercent}%)</span>
                                        {isElectron && hotkeys.toggle && (
                                            <span className="opacity-75">· {hotkeys.toggle} 隱藏</span>
                                        )}
                                    </>
                                )}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-0.5 shrink-0" style={{ WebkitAppRegion: 'no-drag' }}>
                    <button
                        onClick={() => { setShowRegex(true); setShowSettings(false); }}
                        className={cn("poe-icon-btn p-1.5 rounded-[4px] transition-all active:scale-90", showRegex ? "poe-icon-btn-active" : textSecondary)}
                        title={`正規表示式 (${hotkeys.regex || 'F8'})`}
                    >
                        <Search size={13} />
                    </button>
                    <button
                        onClick={openCheatsheetViewer}
                        className={cn("poe-icon-btn relative p-1.5 rounded-[4px] transition-all active:scale-90", cheatsheets.length > 0 ? textPrimary : textSecondary)}
                        title={`天賦圖 (${hotkeys.cheatsheet || 'F9'})${cheatsheets.length > 0 ? ` · ${cheatsheets.length} 張` : ''}`}
                    >
                        <ImageIcon size={13} />
                        {cheatsheets.length > 0 && (
                            <span className="absolute top-1 right-1 w-1.5 h-1.5 rotate-45 poe-dot-active" />
                        )}
                    </button>
                    <button
                        onClick={() => setShowSettings(s => !s)}
                        className={cn("poe-icon-btn p-1.5 rounded-[4px] transition-all active:scale-90", showSettings ? "poe-icon-btn-active" : textSecondary)}
                        title="設定"
                    >
                        <Settings size={14} />
                    </button>
                    {isElectron && (<>
                        <button onClick={() => window.electronAPI.minimizeWindow()} className={cn("poe-icon-btn p-1.5 rounded-[4px] transition-colors", textSecondary)} title="最小化"><Minus size={14} /></button>
                        <button onClick={() => window.electronAPI.closeWindow()} className={cn("poe-icon-btn p-1.5 poe-icon-danger rounded-[4px] transition-colors", textSecondary)} title="關閉"><X size={14} /></button>
                    </>)}
                </div>
            </header>

            {/* 全域進度條 / 更新進度條 */}
            <div className="poe-progress-track h-[2px] w-full overflow-hidden shrink-0">
                <motion.div
                    className="h-full poe-progress-fill"
                    initial={false}
                    animate={{ width: `${updateStatus === 'downloading' ? updateProgress : progressPercent}%` }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                />
            </div>

            {/* ===== 設定面板 (可捲動分組) ===== */}
            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className={cn("poe-settings-panel overflow-hidden border-b shrink-0 z-10", cardBg, border)}
                    >
                        <div className="max-h-[62vh] overflow-y-auto custom-scrollbar px-3 py-2.5 space-y-3">

                            {/* Section 1: 攻略版本 */}
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <span className="poe-section-label">攻略版本</span>
                                    <span className={cn("text-[10px] font-mono tabular-nums", textSecondary)}>{safeActIdx + 1}/{acts.length} 章節</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    {guideOptions.map(guide => {
                                        const checked = checkedByGuide[guide.id] || {};
                                        const guideTotal = Object.values(guide.guide || {}).flat().length;
                                        const guideDone = Object.values(checked).filter(Boolean).length;
                                        const guidePct = guideTotal > 0 ? Math.round((guideDone / guideTotal) * 100) : 0;
                                        const isActive = guide.id === activeGuideId;
                                        return (
                                            <button key={guide.id} onClick={() => switchGuide(guide.id)}
                                                className={cn("poe-guide-card text-left rounded-[4px] px-2.5 py-2 border transition-all active:scale-95 flex flex-col justify-between", isActive ? "poe-guide-card-active" : "poe-guide-card-idle")}
                                                title={guide.description}>
                                                <div className="flex items-center justify-between gap-1.5">
                                                    <span className="text-[11px] font-bold truncate">{guide.name}</span>
                                                    <span className="text-[9px] font-mono tabular-nums opacity-75 shrink-0">{guideDone}/{guideTotal}</span>
                                                </div>
                                                <div className={cn("mt-0.5 text-[9px] leading-snug truncate", textSecondary)}>{guide.description}</div>
                                                <div className="poe-progress-track h-[2px] w-full rounded-[4px] overflow-hidden mt-1.5">
                                                    <div className="poe-progress-fill h-full" style={{ width: `${guidePct}%` }} />
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Section 2: 外觀與顯示 */}
                            <div className="space-y-2 pt-1 border-t poe-border">
                                <span className="poe-section-label block">外觀與顯示</span>

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-1.5"><Eye size={12} className={textSecondary} /><span className="text-[11px] font-medium">視窗透明度</span></div>
                                        <span className={cn("poe-chip text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-[2px]", textSecondary)}>{Math.round(opacity * 100)}%</span>
                                    </div>
                                    <input type="range" min="0.1" max="1" step="0.05" value={opacity} onChange={e => handleOpacity(parseFloat(e.target.value))} className="poe-range w-full h-1 rounded-[4px] appearance-none cursor-pointer" />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => setDark(d => !d)}
                                        className="poe-action-secondary flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 justify-center min-w-0">
                                        {dark ? <Sun size={12} /> : <Moon size={12} />}
                                        <span>{dark ? '淺色羊皮紙' : '深色暗黑'}</span>
                                    </button>
                                    <button onClick={() => setShowFontSizeMenu(v => !v)}
                                        className="poe-font-size-trigger poe-action-secondary w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95"
                                        title="選擇文字大小"
                                        aria-expanded={showFontSizeMenu}
                                        aria-haspopup="menu">
                                        <Type size={12} />
                                        <span className="truncate">文字大小</span>
                                        <span className="font-mono text-[10px] opacity-75">{fontSize}px</span>
                                    </button>
                                </div>

                                {showFontSizeMenu && (
                                    <div className="poe-font-size-menu grid grid-cols-4 gap-1 rounded-[4px] border p-1" role="menu" aria-label="文字大小選單">
                                        {FONT_SIZE_OPTIONS.map(size => (
                                            <button key={size}
                                                onClick={() => { handleFontSize(size); setShowFontSizeMenu(false); }}
                                                className={cn("flex items-center justify-center rounded-[2px] px-2 py-1.5 text-[10px] font-medium transition-all active:scale-95",
                                                    size === fontSize ? "poe-font-size-option-active" : "poe-font-size-option"
                                                )}
                                                role="menuitem">
                                                {size === 13 ? '預設' : `${size}px`}
                                            </button>
                                        ))}
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => setShowTimer(v => !v)}
                                        className={cn("flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0",
                                            showTimer ? "poe-action-success" : "poe-action-muted opacity-75"
                                        )}>
                                        <Timer size={12} /><span>{showTimer ? '計時器：顯示' : '計時器：隱藏'}</span>
                                    </button>
                                    <button onClick={() => setShowGuide(v => !v)}
                                        className={cn("flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0",
                                            showGuide ? "poe-action-success" : "poe-action-muted opacity-75"
                                        )}>
                                        <ListChecks size={12} /><span>{showGuide ? '攻略：顯示' : '攻略：隱藏'}</span>
                                    </button>
                                </div>
                            </div>

                            {/* Section 3: 工具與資源 */}
                            <div className="space-y-2 pt-1 border-t poe-border">
                                <span className="poe-section-label block">工具與資源</span>

                                <div className="grid grid-cols-2 gap-2">
                                    <button onClick={() => { setShowEditor(true); setShowSettings(false); }}
                                        className="poe-action-secondary flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0">
                                        <FileEdit size={12} /><span>編輯劇情攻略</span>
                                    </button>
                                    <button onClick={() => { setShowRegex(true); setShowSettings(false); }}
                                        className="poe-action-secondary flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0">
                                        <Search size={12} /><span>正規表示式</span>
                                    </button>
                                    <div className="flex items-center gap-1 min-w-0">
                                        <button
                                            onClick={() => { setShowSettings(false); openCheatsheetViewer(); }}
                                            className="poe-action-secondary flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0">
                                            <ImageIcon size={12} className="shrink-0" /><span className="truncate">天賦圖</span>
                                            <span className="font-mono text-[10px] opacity-80">({cheatsheets.length})</span>
                                        </button>
                                        {cheatsheets.length > 0 && (
                                            <button onClick={() => { setCheatsheets([]); toast('已清除所有天賦圖'); }}
                                                className="p-1.5 poe-icon-danger rounded-[4px] transition-colors shrink-0" title="清除全部天賦圖">
                                                <X size={12} />
                                            </button>
                                        )}
                                    </div>
                                    <button onClick={() => { setShowHotkeySettings(true); setShowSettings(false); }}
                                        className="poe-action-secondary flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[4px] text-[11px] font-medium transition-all active:scale-95 min-w-0"
                                        title={isElectron ? "設定全域快捷鍵" : "瀏覽器預覽可調整顯示值，實際全域快捷鍵需使用 Electron 版"}>
                                        <Keyboard size={12} /><span>自訂快捷鍵</span>
                                    </button>
                                </div>

                                {/* 系統操作列 */}
                                <div className="grid grid-cols-3 gap-1.5">
                                    <button onClick={resetAll}
                                        className="poe-danger-subtle flex items-center justify-center gap-1 px-2 py-1.5 rounded-[4px] text-[10px] font-medium transition-all active:scale-95"
                                        title="重置目前攻略的任務勾選與計時">
                                        <RotateCcw size={11} /><span>重置進度</span>
                                    </button>
                                    <button onClick={() => {
                                        if (!isElectron) {
                                            toast('Electron 版才支援檢查更新');
                                            return;
                                        }
                                        window.electronAPI.checkForUpdates();
                                        toast('正在檢查更新...');
                                        setUpdateStatus('checking');
                                        setTimeout(() => setUpdateStatus(s => (s === 'checking' ? null : s)), 10000);
                                    }}
                                        className="poe-action-secondary flex items-center justify-center gap-1 px-2 py-1.5 rounded-[4px] text-[10px] font-medium transition-all active:scale-95"
                                        title="立刻檢查有無新版本">
                                        <RefreshCw size={11} className={updateStatus === 'checking' ? 'animate-spin' : ''} /><span>檢查更新</span>
                                    </button>
                                    <button onClick={() => {
                                        if (!isElectron) {
                                            toast('Electron 版才支援開啟圖片資料夾');
                                            return;
                                        }
                                        window.electronAPI.openImagesFolder();
                                    }}
                                        className="poe-action-secondary flex items-center justify-center gap-1 px-2 py-1.5 rounded-[4px] text-[10px] font-medium transition-all active:scale-95"
                                        title="開啟圖片儲存目錄尋找/刪除圖片">
                                        <FolderOpen size={11} /><span>圖片目錄</span>
                                    </button>
                                </div>

                                <div className={cn("poe-hotkey-strip text-[9px] px-2.5 py-1.5 rounded-[4px] leading-relaxed text-center", textSecondary)}>
                                    {`${hotkeys.cheatsheet || 'F9'} 天賦圖 · ${hotkeys.regex || 'F8'} 正規表示式 · ${hotkeys.toggle || 'F10'} 隱藏/顯示`}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ===== 計時器 ===== */}
            {showTimer && (
                <div className={cn("poe-timerbar px-3 py-1.5 flex items-center justify-center gap-2.5 shrink-0", cardBg)}>
                    <div className="poe-clock text-xl font-mono font-bold px-3.5 py-1 rounded-[4px] tracking-wider select-none flex items-center gap-2">
                        <span className={cn("w-1.5 h-1.5 rotate-45 transition-colors", isRunning ? "poe-dot-active animate-pulse" : "poe-dot-idle")} />
                        <span>{fmt(elapsedMs)}</span>
                    </div>
                    <button onClick={() => setIsRunning(!isRunning)}
                        className={cn("flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] font-medium text-xs transition-all active:scale-95",
                            isRunning ? "poe-danger-btn" : "poe-primary-btn"
                        )}>
                        {isRunning ? <Pause size={13} /> : <Play size={13} />}
                        <span>{isRunning ? '暫停' : '計時'}</span>
                    </button>
                    <button onClick={() => { setElapsedMs(0); setIsRunning(false); startTimeRef.current = Date.now(); toast('計時器已歸零'); }}
                        className={cn("poe-icon-btn p-1.5 rounded-[4px] transition-all active:scale-90", textSecondary)} title="重置計時">
                        <RotateCcw size={13} />
                    </button>
                </div>
            )}

            {/* ===== 章節導航 + 任務列表 ===== */}
            {showGuide && (<>
                <div ref={chapterMenuRef} className={cn("poe-actbar px-2 py-1.5 flex items-center gap-1 border-b shrink-0 relative z-10", cardBg, border)}>
                    <button onClick={() => { prevAct(); setShowChapterMenu(false); }} className="poe-icon-btn p-1 rounded-[4px] transition-colors active:scale-90 shrink-0" title="上一章">
                        <ChevronLeft size={17} className={textSecondary} />
                    </button>

                    <div className="flex-1 flex items-center justify-center gap-1.5 min-w-0">
                        <button
                            onClick={() => setShowChapterMenu(v => !v)}
                            className="poe-act-pill text-xs font-bold px-2.5 py-1 rounded-[4px] flex items-center gap-1 min-w-0 max-w-full transition-all active:scale-95"
                            title="點擊快速切換章節"
                            aria-expanded={showChapterMenu}
                        >
                            <span className="text-[8px] opacity-70 shrink-0">◆</span>
                            <span className="truncate">{currentAct}</span>
                            <ChevronDown size={12} className={cn("shrink-0 transition-transform", showChapterMenu && "rotate-180")} />
                        </button>
                        <span className={cn("text-[9px] font-mono tabular-nums font-medium whitespace-nowrap shrink-0", textSecondary)}>
                            {currentCompleted}/{currentTasks.length}
                        </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                        <button
                            onClick={() => setHideCompleted(v => !v)}
                            className={cn("poe-icon-btn p-1.5 rounded-[4px] transition-colors active:scale-90",
                                hideCompleted ? "poe-icon-btn-active" : textSecondary
                            )}
                            title={hideCompleted ? "顯示已完成任務" : "隱藏已完成任務"}
                            aria-pressed={hideCompleted}
                        >
                            {hideCompleted ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button onClick={() => { nextAct(); setShowChapterMenu(false); }} className="poe-icon-btn p-1 rounded-[4px] transition-colors active:scale-90" title="下一章">
                            <ChevronRight size={17} className={textSecondary} />
                        </button>
                    </div>

                    {/* 章節快速跳轉選單 */}
                    <AnimatePresence>
                        {showChapterMenu && (
                            <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                transition={{ duration: 0.14 }}
                                className="poe-chapter-menu absolute left-2 right-2 top-full mt-1 rounded-[4px] p-1.5 max-h-[55vh] overflow-y-auto custom-scrollbar z-30 space-y-0.5"
                            >
                                {acts.map((actName, idx) => {
                                    const tasks = guideData[actName] || [];
                                    const done = tasks.filter(t => checkedTasks[`${actName}_${t}`]).length;
                                    const allDone = tasks.length > 0 && done === tasks.length;
                                    const isCurrent = idx === safeActIdx;
                                    return (
                                        <button
                                            key={actName}
                                            onClick={() => { setActIdx(idx); setShowChapterMenu(false); }}
                                            className={cn(
                                                "poe-chapter-item w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] text-left text-xs border border-transparent transition-colors",
                                                isCurrent && "poe-chapter-item-active font-bold"
                                            )}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className={cn("w-4 h-4 rounded-[2px] flex items-center justify-center text-[9px] font-mono shrink-0",
                                                    allDone ? "poe-chapter-done-badge" : "opacity-55"
                                                )}>
                                                    {allDone ? <Check size={10} strokeWidth={3} /> : idx + 1}
                                                </span>
                                                <span className="truncate">{actName}</span>
                                            </div>
                                            <span className="text-[10px] font-mono tabular-nums opacity-70 shrink-0">{done}/{tasks.length}</span>
                                        </button>
                                    );
                                })}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* 本章進度條 */}
                <div className="poe-progress-track h-[3px] shrink-0">
                    <motion.div className="h-full poe-progress-fill rounded-r-full" initial={false} animate={{ width: `${currentPercent}%` }} transition={{ duration: 0.28, ease: 'easeOut' }} />
                </div>

                {/* 任務列表 */}
                <main className="poe-tasklist flex-1 overflow-y-auto px-2.5 py-2 custom-scrollbar">
                    <AnimatePresence mode="wait">
                        <motion.div key={currentAct} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.14 }} className="space-y-1 pb-4">
                            {currentTasks.map((task, index) => {
                                const isChecked = !!checkedTasks[`${currentAct}_${task}`];
                                if (hideCompleted && isChecked) return null;
                                const isSubTask = /^\s+/.test(task) || task.trimStart().startsWith('-') || task.trimStart().startsWith('>');
                                const isNote = task.trimStart().startsWith('※');
                                const isNext = index === firstOpenIndex;

                                return (
                                    <motion.div
                                        key={`${currentAct}_${index}`}
                                        layout="position"
                                        initial={{ opacity: 0, y: 4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.14 }}
                                        whileTap={{ scale: 0.985 }}
                                        onClick={() => toggleTask(task)}
                                        className={cn(
                                            "poe-task flex items-start gap-2.5 px-2.5 py-1.5 rounded-[4px] border cursor-pointer group transition-all",
                                            isSubTask && "ml-5 poe-task-sub",
                                            isChecked
                                                ? "poe-task-done"
                                                : isNext
                                                    ? "poe-task-open poe-task-next"
                                                    : isNote
                                                        ? "poe-task-open poe-task-note"
                                                        : "poe-task-open"
                                        )}
                                    >
                                        <div className={cn(
                                            "poe-checkbox mt-[3px] w-4 h-4 rounded-[2px] border-[1.5px] flex items-center justify-center transition-all shrink-0",
                                            isChecked ? "poe-checkbox-done" : "poe-checkbox-open"
                                        )}>
                                            {isChecked && (
                                                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                                                    <Check size={10} strokeWidth={4} />
                                                </motion.div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <span
                                                style={{ fontSize: `${fontSize}px`, fontFamily: TASK_FONT_FAMILY }}
                                                className={cn(
                                                    "leading-relaxed select-none break-words",
                                                    isChecked && "line-through opacity-80"
                                                )}
                                            >
                                                {renderFormattedTask(task)}
                                            </span>
                                        </div>
                                        {isNext && !isChecked && (
                                            <span className="poe-next-pill px-1.5 py-0.5 rounded-[2px] font-bold shrink-0 mt-0.5 select-none">
                                                下一步
                                            </span>
                                        )}
                                    </motion.div>
                                );
                            })}

                            {/* 本章完成提示卡 */}
                            {isChapterComplete && (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="poe-complete-card rounded-[4px] p-3 mt-2 flex items-center justify-between gap-2"
                                >
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Sparkles size={15} className="poe-gold-accent shrink-0" />
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold truncate">
                                                {hasNextAct ? '本章任務已全部完成！' : '恭喜！全部章節已完成'}
                                            </p>
                                            {hasNextAct && (
                                                <p className={cn("text-[10px] truncate", textSecondary)}>下一章：{nextActName}</p>
                                            )}
                                        </div>
                                    </div>
                                    {hasNextAct && (
                                        <button
                                            onClick={nextAct}
                                            className="poe-primary-btn flex items-center gap-1 px-3 py-1.5 rounded-[4px] text-[11px] font-bold shrink-0"
                                        >
                                            <span>下一章</span>
                                            <ArrowRight size={12} />
                                        </button>
                                    )}
                                </motion.div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </>)}

            {/* ===== 右下角縮放把手 ===== */}
            {isElectron && (
                <div className={cn("absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize flex items-end justify-end p-0.5 pointer-events-none transition-colors", textSecondary)}
                    style={{ WebkitAppRegion: 'no-drag' }}>
                    <GripVertical size={12} className="rotate-[-45deg] opacity-40" />
                </div>
            )}

            {/* ===== 攻略編輯器 ===== */}
            <AnimatePresence>
                {showEditor && (
                    <GuideEditor guideData={guideData} guideMeta={activeGuide} onSave={handleGuideSave} onClose={() => setShowEditor(false)} onReset={handleGuideReset} />
                )}
            </AnimatePresence>

            {/* ===== 天賦圖視窗 ===== */}
            <AnimatePresence>
                {!isElectron && showCheatsheet && (
                    <CheatsheetViewer
                        viewerId="cheatsheet"
                        images={cheatsheets}
                        onImagesChange={setCheatsheets}
                        onClose={() => setShowCheatsheet(false)}
                        hotkeyLabel={hotkeys.cheatsheet}
                    />
                )}
            </AnimatePresence>

            {/* ===== Regex 視窗 ===== */}
            <AnimatePresence>
                {showRegex && (
                    <RegexModal regexes={regexes} setRegexes={setRegexes} onClose={() => setShowRegex(false)} toast={toast} hotkeyLabel={hotkeys.regex} />
                )}
            </AnimatePresence>

            {/* ===== 快捷鍵設定 Modal ===== */}
            <AnimatePresence>
                {showHotkeySettings && (
                    <HotkeySettingsModal hotkeys={hotkeys} onSave={async (newHk) => {
                        if (isElectron) {
                            const result = await window.electronAPI.setHotkeys(newHk);
                            setHotkeys(result);
                        } else {
                            setHotkeys(newHk);
                        }
                        setShowHotkeySettings(false);
                        toast(isElectron ? '快捷鍵已更新' : '快捷鍵顯示已更新，Electron 版才會註冊全域快捷鍵');
                    }} onClose={() => setShowHotkeySettings(false)} />
                )}
            </AnimatePresence>

            {/* ===== 重置確認 Modal ===== */}
            <AnimatePresence>
                {showResetConfirm && (
                    <ConfirmModal
                        title="重置開荒進度"
                        message={`確定要重置「${activeGuide.name}」的任務勾選、目前章節與計時器嗎？其他攻略的進度不會受到影響。`}
                        confirmLabel="確認重置"
                        onConfirm={confirmResetAll}
                        onClose={() => setShowResetConfirm(false)}
                    />
                )}
            </AnimatePresence>

            <Toast message={toastMsg} visible={toastVisible} />
        </div>
    );
};

export default App;
