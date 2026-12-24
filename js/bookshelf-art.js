/* Small subject illustrations for the university shelf. The SVGs live in
 * the page so they also work when opening study.html directly from disk. */
window.shelfIllustration = (function () {
  'use strict';

  const paint = {
    glass: `<linearGradient id="glass" x2=".7" y2="1">
      <stop stop-color="#fff"/><stop offset=".36" stop-color="var(--pale)"/>
      <stop offset="1" stop-color="var(--bright)"/></linearGradient>`,
    enamel: `<linearGradient id="enamel" x2=".3" y2="1">
      <stop stop-color="var(--pale)"/><stop offset=".46" stop-color="var(--tint)"/>
      <stop offset="1" stop-color="var(--deep)"/></linearGradient>`,
    rim: `<linearGradient id="rim">
      <stop stop-color="var(--deep)"/><stop offset=".25" stop-color="var(--bright)"/>
      <stop offset=".48" stop-color="var(--pale)"/><stop offset="1" stop-color="var(--tint)"/></linearGradient>`,
    ink: `<linearGradient id="ink" x2=".4" y2="1">
      <stop stop-color="#566b8b"/><stop offset="1" stop-color="#142445"/></linearGradient>`,
    brass: `<linearGradient id="brass" x2=".55" y2="1">
      <stop stop-color="#fff4bc"/><stop offset=".5" stop-color="#ffce68"/>
      <stop offset="1" stop-color="#de8427"/></linearGradient>`,
    bead: `<radialGradient id="bead" cx=".31" cy=".21" r=".87">
      <stop stop-color="white"/><stop offset=".24" stop-color="var(--pale)"/>
      <stop offset=".73" stop-color="var(--tint)"/><stop offset="1" stop-color="var(--deep)"/></radialGradient>`
  };

  function bead(x,y,r) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bead)" stroke="var(--deep)" stroke-width=".8"/>`;
  }
  function gold(x,y,r) {
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#brass)" stroke="#b87728" stroke-width="1"/>`;
  }

  // Project a saddle surface in strips so the near mesh hides the far edge.
  function saddle() {
    function point(u,v) {
      return (48 + 29*u + 10*v).toFixed(1) + ',' + (39 + 4*u + 13*v - 20*(u*u - v*v)).toFixed(1);
    }
    let mesh = '';
    for (let j = 0; j < 8; j++) {
      const v = j/4 - 1, far = [], near = [];
      for (let i = 0; i <= 12; i++) {
        far.push(point(i/6 - 1, v));
        near.push(point(i/6 - 1, v + .25));
      }
      const fill = j < 2 ? 'var(--bright)' : j < 5 ? 'var(--pale)' : 'url(#glass)';
      mesh += `<path d="M${far.join(' ')} L${[...near].reverse().join(' ')}Z" fill="${fill}"/>
        <path d="${far.map((p,i) => 'M'+p+'L'+near[i]).join('')}"/>`;
    }
    return mesh;
  }

  const drawings = {
    'tsinghua-yao-ai': `
      <g stroke="var(--bright)" stroke-width="1.9">
        <path d="M14 20L46 11L81 27L46 30L14 20L46 49L81 27L46 68L14 20"/>
        <path d="M14 60L46 11L81 53L46 30L14 60L46 49L81 53L46 68L14 60M14 40L46 11M14 40L46 68"/>
      </g>
      <path d="M14 40L46 30L81 27M14 60L46 49L81 27" stroke="var(--deep)" stroke-width="2.5"/>
      ${[20,40,60].map(y=>bead(14,y,6.5)).join('')}
      ${[27,53].map(y=>bead(81,y,7.5)).join('')}
      <g class="art-move" style="--grow:1.07">
        ${bead(46,11,6)}${gold(46,30,7.5)}${bead(46,49,7)}${bead(46,68,6)}
      </g>`,

    'mit-eecs-cs': `
      <path d="M41 52L38 68H58L55 52Z" fill="url(#rim)" stroke="var(--deep)"/>
      <rect x="29" y="67" width="38" height="5" rx="2.5" fill="url(#glass)" stroke="var(--deep)"/>
      <rect x="8" y="9" width="80" height="50" rx="7" fill="url(#enamel)" stroke="var(--deep)"/>
      <rect x="11" y="12" width="74" height="43" rx="5" fill="url(#ink)"/>
      <path d="M17 18H18" stroke="#ff9494" stroke-width="4"/>
      <path d="M24 18H25" stroke="#ffd576" stroke-width="4"/>
      <path d="M31 18H32" stroke="#73e4c0" stroke-width="4"/>
      <path d="M35 28L25 36L35 44M61 28L71 36L61 44" stroke="#91eaff" stroke-width="4"/>
      <path class="art-move" style="--turn:7deg" d="M52 25L44 47" stroke="#fff" stroke-width="4"/>`,

    'pku-psych': `
      <path d="M29 72V60C29 52 16 49 16 32C16 14 30 6 46 6C61 6 73 16 73 31L81 42Q82 45 73 45L72 54Q72 61 65 61H57V72Z"
        fill="url(#glass)" stroke="var(--deep)" stroke-width="1.8"/>
      <path d="M30 52Q40 59 52 56L38 72H29V60Z" fill="var(--tint)" opacity=".28"/>
      <path d="M64 37Q66 40 69 37" stroke="var(--deep)" stroke-width="2.4"/>
      <g class="art-move" style="transform-origin:45px 29px;--turn:-5deg">
        <path d="M34 42C20 41 20 26 27 24Q26 17 36 17Q41 9 50 14Q60 12 62 21C72 25 67 36 60 36Q56 43 47 39Q40 47 34 42Z" fill="url(#enamel)" stroke="var(--deep)"/>
        <path d="M36 17Q32 24 40 26M27 33Q32 28 37 34M49 15Q43 23 51 27Q54 31 47 39M62 21Q55 20 56 25M60 36Q63 29 57 29" stroke="#fff" stroke-width="2.4"/>
      </g>`,

    'oxford-ppe': `
      <path d="M13 29H83V60H13Z" fill="url(#enamel)"/>
      ${[20,39,57,76].map(x=>`
        <path d="M${x-5} 29h10l1 30h-12Z" fill="url(#rim)" stroke="var(--deep)"/>
        <path d="M${x-6} 30h12M${x-6} 59h12" stroke="var(--deep)" stroke-width="4"/>`).join('')}
      <g stroke="var(--deep)">
        <path d="M9 23L48 5L87 23V28H9Z" fill="url(#glass)"/>
        <path d="M21 22L48 10L75 22Z" fill="url(#enamel)"/>
        <rect x="12" y="60" width="72" height="6" rx="1" fill="url(#glass)"/>
        <rect x="7" y="66" width="82" height="6" rx="2" fill="url(#glass)"/>
      </g>
      <g class="art-move" style="transform-origin:48px 18px;--grow:1.18">${gold(48,18,4.5)}</g>`,

    'fudan-finance': `
      <g stroke="var(--deep)" stroke-width="1.1">
        ${[20,39,58].map((x,i)=>`
          <rect x="${x-7}" y="${48-14*i}" width="15" height="${20+14*i}" rx="2" fill="url(#rim)"/>
          <path d="M${x-4} ${51-14*i}h9" stroke="#fff8dd" stroke-width="2"/>`).join('')}
      </g>
      <path d="M9 36L28 21L40 24L63 6M52 6H64L63 17" stroke="var(--deep)" stroke-width="3.6"/>
      <g class="art-move" style="--lift:-3px">
        <circle cx="70" cy="53" r="19" fill="url(#brass)" stroke="#b66a1f" stroke-width="2"/>
        <circle cx="70" cy="53" r="15" stroke="#fff4c5" stroke-width="2"/>
        <path d="M63 45L70 53L77 45M70 53V63M63 53H77M63 58H77" stroke="#a45e13" stroke-width="2.7"/>
      </g>`,

    'nyu-tisch-media': `
      <g transform="rotate(-5 48 40)">
        <rect x="13" y="27" width="70" height="44" rx="5" fill="url(#enamel)" stroke="var(--deep)"/>
        <path d="M13 27H83V38H13Z" fill="url(#ink)"/>
        <path d="M19 38L28 27H37L28 38ZM40 38L49 27H58L49 38ZM61 38L70 27H79L70 38Z" fill="#f5f8ff"/>
        <g class="art-move" style="transform-origin:17px 26px;--turn:-6deg">
          <g transform="rotate(-12 17 26)">
            <rect x="13" y="15" width="70" height="11" rx="2" fill="url(#ink)"/>
            <path d="M19 15L28 26H37L28 15ZM40 15L49 26H58L49 15ZM61 15L70 26H79L70 15Z" fill="var(--pale)"/>
          </g>
        </g>
        <path d="M43 45V64L59 54.5Z" stroke="#fff" stroke-width="2" fill="#fff9f4"/>
        ${gold(17,27,4.4)}
      </g>`,

    'tongji-arch': `
      <path d="M5 62L42 44L91 60L52 78Z" fill="var(--pale)" stroke="var(--bright)"/>
      <g stroke="var(--deep)">
        <path d="M13 57V20L43 6V45Z" fill="url(#glass)"/>
        <path d="M43 6L68 16V55L43 45Z" fill="url(#enamel)"/>
        <path d="M20 24L36 17V43L20 50ZM49 16L62 21V43L49 38Z" fill="url(#ink)"/>
        <path d="M25 41L53 30L84 42L55 55Z" fill="#e6fff7"/>
        <path d="M25 41L55 55V71L25 58Z" fill="url(#glass)"/>
        <path d="M55 55L84 42V58L55 71Z" fill="url(#enamel)"/>
      </g>
      <path d="M28 21V46M20 33L36 26M49 25L62 30M62 55L79 48V56L62 63Z" stroke="var(--bright)" fill="url(#ink)"/>
      <path d="M32 61V50L48 57V68" fill="#193e4a"/>
      <path class="art-move" style="--lift:-2px" d="M37 60V54L42 56V62Z" fill="#ffcf70"/>`,

    'stanford-ml-ds': `
      <path d="M11 11V65H87" stroke="var(--deep)" stroke-width="2.5"/>
      <path d="M17 44Q40 54 52 31Q65 9 85 8L85 29Q70 27 60 46Q43 70 17 58Z" fill="url(#glass)" opacity=".86"/>
      <path d="M17 52C65 65 46 14 85 18" stroke="var(--tint)" stroke-width="4"/>
      <g class="art-move" style="--lift:-2px">
        ${[[21,39],[32,46],[42,34],[52,24],[63,12],[78,7]].map(([x,y])=>bead(x,y,4.6)).join('')}
        ${[[29,59],[50,53],[61,43],[68,28],[81,35]].map(([x,y])=>gold(x,y,4)).join('')}
      </g>`,

    'zju-control': `
      <path d="M17 64A36 36 0 1 1 79 64Z" fill="url(#enamel)" stroke="var(--deep)" stroke-width="2"/>
      <path d="M21 59A31 31 0 1 1 75 59Z" fill="url(#glass)" stroke="white"/>
      <path d="M24 47A25 25 0 0 1 63 23" stroke="var(--tint)" stroke-width="4"/>
      <path d="M68 28Q74 36 72 47" stroke="#fb914b" stroke-width="4"/>
      ${[-90,-60,-30,0,30,60,90].map(a=>`<path transform="rotate(${a} 48 43)" d="M48 23V26" stroke="var(--deep)" stroke-width="2"/>`).join('')}
      <path class="art-move" style="transform-origin:48px 43px;--turn:10deg" d="M45 40L66 25L51 46Z" fill="url(#ink)" stroke="#1c324c"/>
      ${gold(48,43,5.5)}
      <rect x="32" y="53" width="32" height="5" rx="2.5" fill="url(#ink)"/>
      <path d="M13 68H83" stroke="var(--deep)" stroke-width="4"/>`,

    'hit-cs': `
      <g stroke="var(--deep)" stroke-width="3.2">
        ${[0,90,180,270].map(a=>`<path transform="rotate(${a} 48 40)" d="M30 5V15M39 5V15M48 5V15M57 5V15M66 5V15"/>`).join('')}
      </g>
      <rect x="20" y="12" width="56" height="56" rx="7" fill="url(#enamel)" stroke="var(--deep)"/>
      <path d="M24 58V20Q24 16 28 16H67" stroke="white" stroke-width="2" opacity=".7"/>
      <rect x="31" y="23" width="34" height="34" rx="4" fill="url(#ink)" stroke="var(--pale)"/>
      <g class="art-move" style="--grow:1.09">
        <path d="M38 32H45V39H58M58 48H50V44H38" stroke="#8eead4" stroke-width="2.5"/>
        ${gold(38,32,2.8)}${gold(58,48,2.8)}
      </g>`,

    'tudelft-ide': `
      <path d="M10 59C20 7 76 7 86 59" stroke="var(--tint)" stroke-width="3.4"/>
      <path d="M15 20H81" stroke="var(--deep)" stroke-width="1.6"/>
      ${[10,86].map(x=>`<rect x="${x-4}" y="55" width="8" height="8" fill="var(--pale)" stroke="var(--deep)"/>`).join('')}
      ${bead(15,20,4.5)}${bead(81,20,4.5)}
      <g class="art-move" style="--lift:-3px">
        <path d="M48 21L66 48L58 61H38L30 48Z" fill="url(#glass)" stroke="var(--deep)" stroke-width="1.8"/>
        <path d="M48 21L30 48L38 61H48Z" fill="var(--tint)" opacity=".35"/>
        <path d="M48 22V44" stroke="var(--deep)" stroke-width="2.4"/>
        ${gold(48,44,4.5)}
        <rect x="32" y="60" width="32" height="11" rx="3" fill="url(#rim)" stroke="var(--deep)"/>
      </g>`,

    'lse-sociology-policy': `
      <path d="M30 13Q48 1 66 13M12 28Q4 41 12 57M84 28Q92 41 84 57" stroke="var(--bright)" stroke-width="2" stroke-dasharray="3 5"/>
      <path d="M10 55V49Q10 36 24 36Q38 36 38 49V55ZM58 55V49Q58 36 72 36Q86 36 86 49V55Z" fill="url(#glass)" stroke="var(--deep)"/>
      ${bead(24,25,10)}${bead(72,25,10)}
      <g class="art-move" style="--lift:-2px">
        <path d="M29 69V62C29 39 67 39 67 62V69Z" fill="url(#enamel)" stroke="var(--deep)"/>
        <path d="M42 48L48 56L54 48" fill="#fff"/>
        ${gold(48,33,12.5)}
      </g>`,

    'sjtu-me': `
      <g class="art-move" style="transform-origin:35px 45px;--turn:10deg">
        <circle cx="35" cy="45" r="21" fill="none" stroke="var(--deep)" stroke-width="12" stroke-dasharray="8.25 8.25" stroke-linecap="butt"/>
        <circle cx="35" cy="43" r="21" fill="none" stroke="var(--tint)" stroke-width="12" stroke-dasharray="8.25 8.25" stroke-linecap="butt"/>
        <circle cx="35" cy="43" r="21" fill="url(#glass)" stroke="var(--deep)"/>
        <circle cx="35" cy="43" r="14" fill="url(#enamel)"/>
        <circle cx="35" cy="43" r="8" fill="#e4efff" stroke="var(--deep)" stroke-width="2"/>
      </g>
      <g class="art-move" style="transform-origin:71px 23px;--turn:-14deg">
        <circle cx="71" cy="23" r="13" fill="url(#brass)" stroke="#ca8330" stroke-width="10" stroke-dasharray="6.8 6.8" stroke-linecap="butt"/>
        ${gold(71,23,13)}
        <circle cx="71" cy="23" r="5.5" fill="#fff7df" stroke="#af6d2b" stroke-width="2"/>
      </g>`,

    'unsw-se': `
      <g stroke="var(--deep)" stroke-width="1.6">
        <path d="M10 52L48 34L86 52V57L48 75L10 57Z" fill="url(#ink)"/>
        <path d="M10 38L48 20L86 38V43L48 61L10 43Z" fill="url(#enamel)"/>
      </g>
      <g class="art-move" style="--lift:-3px">
        <path d="M10 24L48 6L86 24V29L48 47L10 29Z" fill="url(#brass)" stroke="var(--deep)"/>
        <path d="M10 24L48 6L86 24L48 42Z" fill="url(#glass)" stroke="var(--deep)"/>
        <path d="M32 24H48V17M48 24H64" stroke="var(--deep)" stroke-width="2.5"/>
        ${bead(32,24,4)}${bead(48,16,4)}${bead(64,24,4)}
      </g>`,

    'xjtu-ee': `
      <path d="M7 41Q13 41 22 31M89 41Q83 41 74 31M4 56Q13 56 25 46M92 56Q83 56 71 46" stroke="var(--bright)" stroke-width="2"/>
      <path d="M26 71L39 36L48 7L57 36L70 71M31 58L61 44M65 58L35 44M37 29L59 42M59 29L37 42M30 58H66M19 27L48 18L77 27ZM15 42L48 32L81 42Z" stroke="var(--deep)" stroke-width="2.7"/>
      <path d="M22 27V33M74 27V33M25 42V48M71 42V48" stroke="var(--tint)" stroke-width="4"/>
      <g class="art-move" style="--lift:-2px">
        <path d="M63 7L50 29H61L48 53L74 23H63L75 7Z" fill="url(#brass)" stroke="#b57019"/>
      </g>`,

    'nju-astronomy': `
      <g class="art-move" style="--turn:-5deg">
        <ellipse cx="48" cy="40" rx="44" ry="13" transform="rotate(-23 48 40)" stroke="var(--bright)" stroke-width="5"/>
        ${bead(48,40,28)}
        <path d="M9 56C17 73 93 38 88 23" stroke="#bd813a" stroke-width="6"/>
        <path d="M9 55C17 72 93 37 88 22" stroke="#ffdfa1" stroke-width="4"/>
        <path d="M30 33Q33 24 43 21" stroke="white" stroke-width="3" opacity=".83"/>
      </g>
      <path d="M13 8L15 14L21 16L15 18L13 24L11 18L5 16L11 14ZM80 54L82 59L87 61L82 63L80 69L78 63L73 61L78 59Z" fill="var(--tint)"/>
      ${gold(74,10,3)}`,

    'unimelb-art-design': `
      <path fill-rule="evenodd" d="M44 11C22 11 8 24 8 43C8 62 27 74 45 72Q62 69 54 59C48 51 54 45 65 47C89 51 81 11 44 11ZM27 53a6 6 0 1 0 12 0a6 6 0 1 0-12 0Z" fill="url(#glass)" stroke="var(--deep)" stroke-width="1.6"/>
      <circle cx="20" cy="38" r="5.7" fill="#ec646b"/>
      ${gold(31,25,5.7)}
      <circle cx="47" cy="22" r="5.7" fill="#16b69d"/>
      <circle cx="62" cy="30" r="5.7" fill="#5883f8"/>
      <g class="art-move" style="transform-origin:63px 59px;--turn:5deg">
        <path d="M60 50L85 9Q88 5 90 10L70 56Z" fill="url(#enamel)" stroke="var(--deep)"/>
        <path d="M65 42L74 47L68 58L58 52Z" fill="url(#brass)" stroke="#a66c26"/>
        <path d="M58 52Q48 52 48 63Q48 69 42 70Q64 76 68 58Z" fill="url(#ink)" stroke="var(--deep)"/>
        <path d="M42 70Q56 66 60 58Q61 68 57 71Z" fill="#ec719c"/>
      </g>`,

    'yale-philosophy': `
      <path d="M8 21L48 27L88 21V64L48 72L8 64Z" fill="url(#enamel)" stroke="var(--deep)"/>
      <path d="M12 16Q34 15 48 24Q62 15 84 16V60Q64 59 48 68Q32 59 12 60Z" fill="url(#glass)" stroke="var(--deep)"/>
      <path d="M15 11Q34 10 48 20Q62 10 81 11V55Q62 54 48 64Q34 54 15 55Z" fill="#fff8e7" stroke="#bd9050"/>
      <path d="M48 21V63M22 24L40 29M22 32L40 37M22 40L35 44M56 29L74 24M56 37L74 32M56 45L70 41" stroke="#ba965d" stroke-width="2"/>
      <path class="art-move" style="--lift:-2px" d="M61 15L71 12V37L66 33L61 40Z" fill="url(#enamel)" stroke="var(--deep)"/>`,

    'eth-robotics': `
      <path d="M11 62L16 56H47L52 62V69Q32 76 11 69Z" fill="url(#rim)" stroke="var(--deep)"/>
      <ellipse cx="31.5" cy="62" rx="20.5" ry="5" fill="url(#glass)" stroke="var(--deep)"/>
      <path d="M21 61V52H43V61Q32 65 21 61Z" fill="url(#ink)"/>
      <g stroke="var(--deep)">
        <path d="M25 57L12 28Q9 20 17 17Q25 15 28 23L40 50Z" fill="url(#glass)"/>
        <path d="M18 28L30 54" stroke="var(--tint)" stroke-width="5"/>
        <path d="M18 18L51 8L56 21L21 32Z" fill="url(#enamel)"/>
        <path d="M26 19L48 12" stroke="white" opacity=".8" stroke-width="2.5"/>
        <path d="M57 10L78 27L70 36L48 20Z" fill="url(#glass)"/>
      </g>
      ${bead(32,53,10)}${bead(20,25,10)}${bead(54,15,8)}
      <path d="M32 53h.1M20 25h.1M54 15h.1" stroke="url(#ink)" stroke-width="6"/>
      <g class="art-move" style="transform-origin:73px 31px;--turn:6deg">
        <path d="M73 31V40M66 55L61 48L67 40H79L85 48L80 55" stroke="var(--metal,url(#ink))" stroke-width="5"/>
        ${bead(73,31,6)}
        <path d="M66 50L73 46L80 50V58L73 62L66 58Z" fill="url(#brass)" stroke="#bd7d2b"/>
        <path d="M66 50L73 54L80 50M73 54V62" stroke="#b97727"/>
      </g>`,

    'cuc-media': `
      <g class="art-move" style="--grow:1.07" stroke="var(--tint)" stroke-width="3.3">
        <path d="M22 20Q13 30 22 40M74 20Q83 30 74 40"/>
        <path d="M15 14Q1 30 15 46M81 14Q95 30 81 46" opacity=".48"/>
      </g>
      <path d="M48 58V69" stroke="var(--metal,#354467)" stroke-width="7"/>
      <rect x="31" y="67" width="34" height="6" rx="3" fill="var(--metal,url(#ink))"/>
      <path d="M27 34V38A21 21 0 0 0 69 38V34" stroke="var(--metal,url(#ink))" stroke-width="5"/>
      <rect x="33" y="6" width="30" height="46" rx="15" fill="url(#enamel)" stroke="var(--deep)"/>
      <path d="M37 28V20Q37 12 45 10" stroke="white" opacity=".72" stroke-width="2.5"/>
      <path d="M34 21H42M34 27H42M34 33H42M62 21H54M62 27H54M62 33H54" stroke="var(--deep)" stroke-width="3.4"/>
      <circle cx="48" cy="42" r="3.2" fill="#fff8df"/>
      ${gold(27,34,3.5)}${gold(69,34,3.5)}`,

    'harvard-econ': `
      <path d="M14 12H84M14 29H84M14 46H84M31 12V64M48 12V64M65 12V64M82 12V64" stroke="var(--line-art)" stroke-width="1"/>
      <path d="M14 11V65H88M10 14L14 8L18 14M84 61L90 65L84 69" stroke="var(--deep)" stroke-width="2.5"/>
      <path d="M21 57Q54 45 80 12L80 57Z" fill="url(#glass)" opacity=".6"/>
      <path d="M14 39H52V65" stroke="var(--deep)" stroke-dasharray="3 4"/>
      <path d="M22 14Q44 40 81 52" stroke="#4699d9" stroke-width="5"/>
      <path d="M21 57Q54 45 80 12" stroke="url(#enamel)" stroke-width="5"/>
      <path d="M73 13L81 10L81 19" stroke="var(--tint)" stroke-width="4"/>
      <g class="art-move" style="transform-origin:52px 39px;--grow:1.14">
        <circle cx="52" cy="39" r="9" fill="white" opacity=".85"/>${gold(52,39,6)}
      </g>`,

    'ruc-law': `
      <path d="M44 61L46 16H50L52 61Z" fill="url(#rim)" stroke="var(--deep)"/>
      <path d="M36 61H60L64 67H32Z" fill="url(#brass)" stroke="#bd7922"/>
      <rect x="26" y="66" width="44" height="6" rx="3" fill="url(#enamel)" stroke="var(--deep)"/>
      <g class="art-move" style="transform-origin:48px 20px;--turn:-4deg">
        <path d="M18 25Q30 26 40 20Q48 15 56 20Q66 26 78 25" stroke="var(--deep)" stroke-width="4"/>
        <path d="M7 48L21 25L35 48M61 48L75 25L89 48" stroke="#bd852f" stroke-width="2.2"/>
        <path d="M6 48H36Q33 59 21 59Q9 59 6 48ZM60 48H90Q87 59 75 59Q63 59 60 48Z" fill="url(#enamel)" stroke="var(--deep)"/>
        <path d="M6 48H36M60 48H90" stroke="#f5c364" stroke-width="2.6"/>
        ${gold(21,25,3.2)}${gold(75,25,3.2)}
      </g>
      <path d="M48 7L53 15H43Z" fill="url(#brass)" stroke="#bb782d"/>${gold(48,20,6)}`,

    'cambridge-math': `
      <path d="M10 60L87 33M15 24L81 59M48 72V6M44 11L48 6L52 11" stroke="var(--deep)" stroke-dasharray="3 3" opacity=".64"/>
      <g class="art-move" style="--turn:3deg" stroke="var(--deep)" stroke-width=".82">${saddle()}</g>
      <path d="M48 39V6M44 11L48 6L52 11" stroke="var(--deep)"/>
      ${gold(48,39,3.6)}`,

    'ustc-physics': `
      <g class="art-move" style="--turn:9deg">
        <g stroke="var(--tint)" stroke-width="2.5">
          <ellipse cx="48" cy="40" rx="39" ry="14"/>
          <ellipse cx="48" cy="40" rx="39" ry="14" transform="rotate(60 48 40)"/>
          <ellipse cx="48" cy="40" rx="39" ry="14" transform="rotate(-60 48 40)"/>
        </g>
        ${bead(9,40,5)}${bead(67.5,6.2,5)}${bead(67.5,73.8,5)}
      </g>
      ${gold(48,40,10)}
      <circle cx="45" cy="36" r="3.2" fill="#fffadc"/>`,
  };

  let serial = 0;
  return function shelfIllustration(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','lib-art');
    svg.setAttribute('viewBox','0 0 96 80');
    svg.setAttribute('aria-hidden','true');
    const drawing = Object.hasOwn(drawings, id) ? drawings[id] : drawings['yale-philosophy'];
    // SVG paint servers need distinct names on every card.
    const defs = Object.keys(paint)
      .filter(name => drawing.includes('url(#' + name + ')'))
      .map(name => paint[name]).join('');
    const prefix = 'art-' + (++serial) + '-';
    svg.innerHTML = '<defs>' + defs.replaceAll('id="','id="' + prefix) + '</defs>' +
      drawing.replaceAll('url(#','url(#' + prefix);
    return svg;
  };
})();
