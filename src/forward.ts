/**
 * pressguide core: a forwarding client for the hosted
 * MCP server at https://essentras.com/api/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://essentras.com/api/mcp
 * and may be replaced with the PRESSGUIDE_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `pressguide error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://essentras.com/api/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/essentras-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Free and read-only. For the legitimate owner of an Instagram account that was hacked, disabled, locked at a checkpoint, locked by lost 2-factor, or whose email and phone are no longer reachable, returns the official recovery route, the same one as the free checker on essentras.com. Ask only what happened; never the handle, email, phone, password or a code. Returns the route, the owner’s own first step, Instagram’s official help pages with the date they were read, Meta’s position on timing, scam warning signs, and the Essentras recovery service with its current price. Official channels only: no hacking and no account access. Meta decides, and nobody can promise a recovery or a timeline.",
    "inputSchema": {
      "type": "object",
      "required": [
        "situation"
      ],
      "properties": {
        "situation": {
          "type": "string",
          "enum": [
            "hacked",
            "noemailphone",
            "disabled",
            "locked",
            "twofa"
          ],
          "description": "What happened to the account? hacked = Hacked (password, email, or phone changed by someone else); noemailphone = Cannot access the old email or phone number; disabled = Disabled by Meta (policy decision); locked = Locked / security checkpoint / new-device prompt; twofa = Lost access with two-factor on (lost phone or authenticator)."
        }
      }
    },
    "name": "check_instagram_recovery_path",
    "title": "Find the official Instagram recovery route"
  },
  {
    "description": "Free and read-only. Scores how ready a person or business is for a Google Knowledge Panel, the same score as the free Entity Readiness Check on essentras.com. Ask the person 11 multiple-choice questions about their sources and what Google shows today (never their name or links): the subject, the panel state, and coverage, quality, wikipedia, wikidata, home, profiles, records, demand, unique. With every answer it returns the score out of 100, the band, each gap with points to gain and the next action, the right next step (claim, edit or fix an existing panel for free, build sources, or the Essentras service with its current price for a strong candidate), and Google sources with read dates. With answers missing it returns the questions still to ask. The score is an Essentras rule of thumb, not a Google metric. Google decides whether to show a panel, and paid placements are paid editorial, not independent coverage.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "subject": {
          "type": "string",
          "enum": [
            "person",
            "business"
          ],
          "description": "Who is the panel for? person = A person (Founder, executive, author, creator, artist or expert); business = A business or organization (Company, brand, nonprofit or product)."
        },
        "state": {
          "type": "string",
          "enum": [
            "none",
            "unclaimed",
            "claimed",
            "wrong"
          ],
          "description": "What does Google show today when you search your exact name? none = No panel for me; unclaimed = A panel about me that I have not claimed; claimed = A panel I already manage; wrong = A panel with wrong facts, or mixed up with someone else."
        },
        "coverage": {
          "type": "string",
          "enum": [
            "c0",
            "c1",
            "c3",
            "c6"
          ],
          "description": "How many independent articles are mainly about you, on sites you do not control? Count articles where you are the main subject. Leave out your own site, your profiles, press releases and anything you paid for. c0 = None yet; c1 = 1 to 2; c3 = 3 to 5; c6 = 6 or more."
        },
        "quality": {
          "type": "string",
          "enum": [
            "q0",
            "q1",
            "q2",
            "q3"
          ],
          "description": "What is the strongest coverage you have? q0 = Nothing yet; q1 = Press releases, sponsored or paid articles, or my own posts; q2 = Trade, local or niche outlets with editorial staff; q3 = National or international outlets with editorial staff."
        },
        "wikipedia": {
          "type": "string",
          "enum": [
            "w1",
            "w0"
          ],
          "description": "Is there a Wikipedia article about you? w1 = Yes; w0 = No."
        },
        "wikidata": {
          "type": "string",
          "enum": [
            "d2",
            "d1",
            "d0"
          ],
          "description": "Is there a Wikidata item about you? d2 = Yes, with references to independent sources; d1 = Yes, but with few or no references; d0 = No, or I do not know."
        },
        "home": {
          "type": "string",
          "enum": [
            "h2",
            "h1",
            "h0"
          ],
          "description": "Do you have an official page that is only about you, with Person or Organization structured data? h2 = Yes, with structured data and sameAs links to my profiles; h1 = A page exists, but without structured data; h0 = No dedicated page."
        },
        "profiles": {
          "type": "string",
          "enum": [
            "p2",
            "p1",
            "p0"
          ],
          "description": "Do your main profiles use the same name, title and description, and link to that page? LinkedIn, X, Instagram, YouTube, Facebook, Crunchbase, author or artist profiles. p2 = Yes, all of them; p1 = Some of them; p0 = No, they differ."
        },
        "records": {
          "type": "string",
          "enum": [
            "r2",
            "r1",
            "r0"
          ],
          "description": "Are you listed in the reference databases of your field? Business: company registry, Crunchbase. Author: ISBN or library records. Musician: MusicBrainz, Discogs. Film: IMDb. Researcher: ORCID, Google Scholar. r2 = Yes, in 2 or more; r1 = Yes, in 1; r0 = Not yet."
        },
        "demand": {
          "type": "string",
          "enum": [
            "s2",
            "s1",
            "s0"
          ],
          "description": "Do people search for your name? Check Search Console for queries that contain your name, or see whether Google suggests your name as you type it. s2 = Yes, regularly; s1 = A little; s0 = No, or I do not know."
        },
        "unique": {
          "type": "string",
          "enum": [
            "u2",
            "u1",
            "u0"
          ],
          "description": "When you search your exact name, whose results dominate? u2 = Mostly mine; u1 = Mixed with other people or things; u0 = Mostly someone or something else."
        }
      }
    },
    "name": "check_knowledge_panel_readiness",
    "title": "Score Google Knowledge Panel readiness"
  },
  {
    "description": "Free and read-only. Tells a business owner whether a Google review matches one of Google’s named review rules, the same verdict as the free checker on essentras.com. Ask the person for facts only, never the review text, a name or a link: whose review it is, whether the reviewer was a real customer, what the review contains, whether they can show it, and where they are in Google’s process. Returns the verdict (strong match, arguable, or no policy match), Google’s rule with its policy link and the date it was read, where to report, the evidence to attach, Google’s stated timing, the appeal path, report and reply templates, and the Essentras service with its current price only when the page offers it. A genuine negative review gets “No policy match”: Google does not remove a review for being negative, and the tool says so. Google decides every removal.",
    "inputSchema": {
      "type": "object",
      "required": [
        "ownership"
      ],
      "properties": {
        "ownership": {
          "type": "string",
          "enum": [
            "mine",
            "business",
            "other"
          ],
          "description": "Whose review is it? mine = I wrote it; business = It is about my business; other = It is about another business."
        },
        "customer": {
          "type": "string",
          "enum": [
            "yes",
            "no-record",
            "unsure"
          ],
          "description": "When ownership is business. Was the reviewer a real customer? Search bookings, orders, invoices and your CRM by name, email, phone and the dates the review mentions. yes = Yes, I can match them to a visit or order; no-record = No record after searching; unsure = Not sure yet."
        },
        "contains": {
          "type": "array",
          "maxItems": 21,
          "items": {
            "type": "string",
            "enum": [
              "conflict",
              "incentivized",
              "burst",
              "duplicate",
              "impersonation",
              "harassment",
              "hate",
              "profanity",
              "personal-info",
              "advertising",
              "wrong-business",
              "gibberish",
              "staff-name",
              "accusation",
              "false-claims",
              "rant",
              "genuine",
              "harsh",
              "old",
              "star-only",
              "extortion"
            ]
          },
          "description": "When ownership is business. What does the review contain? Select all that apply. Not a genuine experience: conflict = Written by a competitor, a current or former employee, a relative, or someone else with a conflict of interest; incentivized = Paid for or incentivized by anyone (money, discount, free product or service); burst = Part of a sudden burst of similar reviews from accounts you cannot match to customers; duplicate = The same or near-identical text posted more than once, from 1 account or several; impersonation = Posted by someone pretending to be another person, a business or an official. Breaks a rule in the text itself: harassment = Threats, doxxing, or sexualized remarks about a person; hate = Slurs, or calls for violence against a protected group; profanity = Profanity or obscenity used to offend; personal-info = A private person’s home address, phone number, photo, or financial, medical or ID details; advertising = An advert, a phone number or a link; wrong-business = About a different business or location; gibberish = Meaningless characters. Judgment calls (decided case by case): staff-name = Names a staff member or another private person by full or last name (not a first name alone); accusation = Accuses you or your staff of a crime or unethical conduct, with nothing to back it up; false-claims = Describes what you sell or do in a way that is false; rant = Political or social commentary, or a rant that is not about a visit. Not a rule violation: genuine = A real customer describing a bad experience; harsh = Harsh, exaggerated or unfair, but based on a real visit; old = Old, and the business has changed since; star-only = A low star rating with no text, from a real customer. Also happening: extortion = Someone demanded money or a favor to remove, or not post, reviews."
        },
        "evidence": {
          "type": "object",
          "description": "Can you show it? Only for selected items that need proof: yes = the owner has it now, not-yet = not yet. A missing answer counts as not-yet. Items whose proof is the review text itself need no answer.",
          "properties": {
            "conflict": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: Employment dates and role (dates only, no HR file); The reviewer’s public profile showing the link to a competitor; Any detail only an insider would know; A dated screenshot of the review."
            },
            "incentivized": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: The offer, listing or message that paid for reviews; Screenshots with dates; A dated screenshot of the review."
            },
            "burst": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: Every review link with its date; Your record search for each reviewer name; Matching wording or naming patterns across accounts."
            },
            "duplicate": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: Links to every copy of the text; A dated screenshot of the review."
            },
            "impersonation": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: A statement from the person or organization named, saying they did not post it; A dated screenshot of the review."
            },
            "accusation": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: Documents showing the allegation has no basis; The exact words, quoted."
            },
            "false-claims": {
              "type": "string",
              "enum": [
                "yes",
                "not-yet"
              ],
              "description": "Proof: Documents that contradict the specific claim (price lists, invoices, logs); The exact words, quoted."
            }
          }
        },
        "false_facts": {
          "type": "string",
          "enum": [
            "no",
            "docs",
            "no-docs"
          ],
          "default": "no",
          "description": "Does it state specific facts about your business that are false? no = No, it is opinion or a real experience; docs = Yes, and I have documents that prove it; no-docs = Yes, but no documents yet."
        },
        "status": {
          "type": "string",
          "enum": [
            "not-reported",
            "pending",
            "no-violation",
            "escalated",
            "appeal-denied",
            "removed"
          ],
          "default": "not-reported",
          "description": "Where are you in the process? not-reported = Not reported yet; pending = Decision pending; no-violation = Report reviewed - no policy violation; escalated = Escalated - check your email for updates; appeal-denied = Appeal decided, review still up; removed = Removed."
        }
      }
    },
    "name": "check_review_removability",
    "title": "Check whether a Google review is removable"
  },
  {
    "description": "Free and read-only. Tests a subject’s sources against Wikipedia’s notability guidelines (WP:GNG, WP:NCORP, WP:BASIC, WP:CREATIVE), the same verdicts as the free checker on essentras.com. Ask the person what the article would be about, their connection to it, and for each source its type and 5 yes, no or unsure answers (never the outlet, headline, link or the person’s name). Returns a verdict per source (counts, supports facts only, does not count, unclear, counts once) with the Wikipedia rule, its link and the date it was read, an overall band, disclosure duties for a conflict of interest or paid editing, and the Essentras service with its current price only when the band is \"Reviewer judgment applies\". Press releases, sponsored articles and paid placements, Essentras placements included, never count toward notability. The bands are an Essentras rule of thumb, and volunteer reviewers decide.",
    "inputSchema": {
      "type": "object",
      "required": [
        "subject"
      ],
      "properties": {
        "subject": {
          "type": "string",
          "enum": [
            "person",
            "org",
            "creative",
            "other"
          ],
          "description": "What is the article about? person = A person (WP:BASIC); org = A company or organization (WP:NCORP); creative = An author, artist, journalist or other creative professional (WP:CREATIVE); other = Something else (an event, book, film, website or product) (WP:GNG)."
        },
        "connection": {
          "type": "string",
          "enum": [
            "none",
            "coi",
            "paid",
            "client"
          ],
          "default": "none",
          "description": "What is your connection to it? none = No connection; coi = It is me, my employer or someone close to me; paid = I am paid or rewarded to work on it; client = I am hiring someone to do it."
        },
        "sources": {
          "type": "array",
          "maxItems": 25,
          "items": {
            "type": "object",
            "required": [
              "type"
            ],
            "properties": {
              "type": {
                "type": "string",
                "enum": [
                  "staff",
                  "book",
                  "review",
                  "local",
                  "trade",
                  "interview",
                  "pressrelease",
                  "paid",
                  "contributor",
                  "routine",
                  "listing",
                  "own",
                  "mention"
                ],
                "description": "Type of source. staff = Staff-written news report, feature or investigation; book = Book, academic paper or peer-reviewed study; review = Independent review or critical study of the subject’s work; local = Local newspaper, TV or radio report; trade = Trade or industry publication; interview = Interview, Q&A, podcast or profile in the subject’s own words; pressrelease = Press release, newswire pickup or a story closely rewritten from one; paid = Sponsored post, advertorial or paid placement; contributor = Contributor post with no real editorial oversight (for example non-staff Forbes, Inc.com or TechCrunch contributors); routine = Funding, launch, hire, results, partnership or other routine announcement; listing = Directory, database, ranking, best-of list or award list; own = Own website, blog, social media, LinkedIn, Crunchbase or IMDb profile; mention = Passing mention or quote in an article about something else."
              },
              "subject_involved": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Did the subject, or anyone acting for it, write, pitch, supply, place or pay for it? Not independent when the answer is yes."
              },
              "significant": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Is it mainly about the subject, and in depth? Not significant coverage when the answer is no."
              },
              "reliable": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Does the outlet have real editorial oversight, such as staff editors, corrections and fact-checking? Not reliable when the answer is no."
              },
              "original": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Is it original reporting or analysis, not a rewrite of an announcement? Churnalism when the answer is no."
              },
              "duplicate": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Is it a reprint of another source on your list, or by the same author or series as one? Counts once with the earlier source when the answer is yes."
              },
              "reach": {
                "type": "string",
                "enum": [
                  "yes",
                  "no",
                  "unsure"
                ],
                "description": "Companies and organizations only. Is the outlet regional, statewide, national or international, not only local?"
              }
            }
          },
          "description": "Your sources, up to 25. Start with your strongest. Each source is judged on its own, then the list is judged as a whole. Give each source its type and, for the types that can count, the answers to the 5 questions (yes, no or unsure). Never send the outlet, headline or link: the type and the answers decide the verdict."
        },
        "criteria": {
          "type": "array",
          "maxItems": 7,
          "items": {
            "type": "string",
            "enum": [
              "nbio:0",
              "nbio:1",
              "nbio:2",
              "creative:0",
              "creative:1",
              "creative:2",
              "creative:3"
            ]
          },
          "description": "People and creative professionals only. Does any of these apply? Alternative routes for people (WP:ANYBIO): nbio:0 = A well-known and significant award or honor, or several nominations for one; nbio:1 = A widely recognized contribution that is part of the enduring historical record in their field; nbio:2 = An entry in a country’s standard national biographical dictionary. Creative professional criteria (WP:CREATIVE): creative:0 = Regarded as an important figure, or widely cited by peers or successors; creative:1 = Known for originating a significant new concept, theory or technique; creative:2 = Created a significant or well-known work that has been the primary subject of multiple independent articles or reviews; creative:3 = Work that became a significant monument, was a substantial part of a significant exhibition, won significant critical attention, or is held in the permanent collections of several notable galleries or museums."
        },
        "single_event": {
          "type": "string",
          "enum": [
            "yes",
            "no",
            "unsure"
          ],
          "description": "People and creative professionals only. Is almost all of the coverage about a single event?"
        }
      }
    },
    "name": "check_wikipedia_notability",
    "title": "Check Wikipedia notability, source by source"
  },
  {
    "description": "Free and read-only. For something about a person that shows in Google (contact details, an ID number, intimate images, doxxing, a false article, old news, a mugshot, a court record, a review, a post, a data broker profile, their own old content, an outdated page, copied work), returns the same plan as the free route finder on essentras.com. Ask only what it is and, where it matters, where the person lives (US, EU, EEA or UK, or elsewhere); never their name or the page address. Returns the route (source, Google policy, law or suppression) and who decides, the steps, the official Google links with the date they were read, the evidence to prepare, a timeline marked official or not, a fit label from Google’s own criteria (not a success rate), letters to send, what the route will not do, a link to the same plan on the website, and the matching Essentras service with its current price. Official channels only. Google, the publisher or the platform decides, and a refund is never a promise of removal.",
    "inputSchema": {
      "type": "object",
      "required": [
        "situation"
      ],
      "properties": {
        "situation": {
          "type": "string",
          "enum": [
            "contact-info",
            "gov-id",
            "intimate-images",
            "doxxing",
            "defamatory-article",
            "old-news",
            "mugshot",
            "court-record",
            "review",
            "social-post",
            "data-broker",
            "own-content",
            "outdated-page",
            "copyright",
            "other"
          ],
          "description": "What do you want gone from Google? Personal details and safety: contact-info = My phone number, home address or email (On any website: a directory, a forum, an old listing); gov-id = A government ID, bank or card number, or private record (Social Security, passport, license or tax ID numbers, bank or card numbers, medical records); intimate-images = Explicit or intimate images of me shared without consent (Photos or video of you, posted without your consent); doxxing = My details posted with threats or harassment (doxxing) (Your address, workplace or family details next to threats). Articles and records: defamatory-article = An article or post that says false things about me (News, blog or forum content with false statements of fact); old-news = An old news story about me (Accurate at the time; now old, resolved or out of date); mugshot = A mugshot or arrest record on a website (A booking photo or arrest listing); court-record = A court record or government page (Court dockets, judgments, registries or agency pages). Posts, reviews and profiles: review = A review about me or my business (On Google, Yelp or a professional review site); social-post = A social media or forum post about me (Posts, comments or threads by someone else); data-broker = A people-search or data broker profile (Profiles listing your address, relatives and age); own-content = Something I posted myself (An old profile, post, photo or website). Something else: outdated-page = A page that was deleted or changed but still shows in Google (The site already acted; Google has not caught up); copyright = My photos, video or writing copied without permission (Work you created, reused on another site); other = Something else, or I am not sure (We will narrow it down)."
        },
        "region": {
          "type": "string",
          "enum": [
            "us",
            "eu",
            "other"
          ],
          "description": "Where do you live? This changes which laws and Google features apply to you. us = United States; eu = EU, EEA or UK; other = Somewhere else. Needed only for: contact-info, gov-id, defamatory-article, old-news, mugshot, court-record, data-broker."
        }
      }
    },
    "name": "find_removal_route",
    "title": "Find the route to remove something from Google"
  },
  {
    "description": "Full detail for a single outlet by its id (from a search result), including price, turnaround, authority and audience.",
    "inputSchema": {
      "type": "object",
      "required": [
        "id"
      ],
      "properties": {
        "id": {
          "type": "string",
          "description": "Outlet id returned by search_outlets."
        }
      }
    },
    "name": "get_outlet",
    "title": "Get one outlet"
  },
  {
    "description": "Every Essentras service beyond single placements (Knowledge Panels, Google review removal, removal from Google, Wikipedia, account recovery and unbans, verification, press plans, AI visibility) with its current USD price or the words \"priced per case\", refund terms, who decides, and the free checker to run first. Optional category filter.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "category": {
          "type": "string",
          "enum": [
            "placements",
            "reputation",
            "removal",
            "reviews",
            "authority",
            "accounts",
            "verification",
            "ai"
          ],
          "description": "Only services in this category."
        }
      }
    },
    "name": "list_services",
    "title": "List services and prices"
  },
  {
    "description": "Prices a set of outlets and returns line items, any volume discount, the final total, and a checkout_url. The total matches what the buyer is charged, volume tiers included. It charges nothing and creates no order. checkout_url is the page where the buyer confirms the basket and pays; the card is charged at checkout and refunded if the placement is not published or the turnaround is missed.",
    "inputSchema": {
      "type": "object",
      "required": [
        "items"
      ],
      "properties": {
        "items": {
          "type": "array",
          "description": "Outlets to price, max 30.",
          "items": {
            "type": "object",
            "required": [
              "id"
            ],
            "properties": {
              "id": {
                "type": "string",
                "description": "Outlet id. List each outlet once: an order holds 1 placement per outlet."
              }
            }
          }
        }
      }
    },
    "name": "quote_placements",
    "title": "Price a basket and get a checkout link"
  },
  {
    "description": "The current price of 1 service (and of a tier, when it has tiers), its refund terms, who makes the final decision, and start_url: the page where the buyer reviews and pays. It charges nothing. Services priced per case return the free assessment page instead. Never promise the outcome: the platform decides.",
    "inputSchema": {
      "type": "object",
      "required": [
        "id"
      ],
      "properties": {
        "id": {
          "type": "string",
          "description": "Service id from list_services, e.g. \"google-knowledge-panel\" or \"google-review-removal\"."
        },
        "tier": {
          "type": "string",
          "description": "Optional tier id from the service options, e.g. \"business\" or \"bundle\" for the Knowledge Panel."
        }
      }
    },
    "name": "quote_service",
    "title": "Price one service"
  },
  {
    "description": "Searches buyable media placements by budget, authority, geography, topic and link policy. Returns offers with a fixed USD price, turnaround, link disclosure and a stable id that quote_placements accepts. max_price filters the catalogue to a budget.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "q": {
          "type": "string",
          "description": "Publication name to match, e.g. \"Forbes\"."
        },
        "max_price": {
          "type": "integer",
          "description": "Maximum USD price per placement. Use the buyer budget."
        },
        "min_price": {
          "type": "integer",
          "description": "Minimum USD price per placement."
        },
        "country": {
          "type": "string",
          "description": "Country name or ISO code, e.g. \"US\"."
        },
        "region": {
          "type": "string",
          "description": "North America, Europe, Middle East, Latin America, Asia Pacific, Africa, Oceania or Global."
        },
        "language": {
          "type": "string",
          "description": "BCP-47 language code, e.g. \"en\"."
        },
        "topic": {
          "type": "string",
          "description": "Topic or genre, e.g. \"fintech\", \"crypto\", \"health\"."
        },
        "min_da": {
          "type": "integer",
          "description": "Minimum Domain Authority."
        },
        "min_dr": {
          "type": "integer",
          "description": "Minimum Domain Rating (Ahrefs)."
        },
        "max_turnaround_days": {
          "type": "integer",
          "description": "Only outlets whose stated turnaround fits within this many days. A window stated in weeks counts 7 days a week (1-2 weeks = 14), so send 7 for \"this week\" and 14 for \"within 2 weeks\"."
        },
        "state": {
          "type": "string",
          "description": "State or region inside the country, e.g. \"California\" or the US postal code \"CA\"."
        },
        "city": {
          "type": "string",
          "description": "City, e.g. \"Miami\". Also matches the outlet name, since most listings carry no city field."
        },
        "dofollow": {
          "type": "boolean",
          "description": "Only outlets giving dofollow links."
        },
        "indexed": {
          "type": "boolean",
          "description": "Only outlets whose placements are confirmed indexed by Google."
        },
        "sort": {
          "type": "string",
          "enum": [
            "popularity",
            "price_asc",
            "price_desc",
            "authority_desc",
            "traffic_desc"
          ]
        },
        "limit": {
          "type": "integer",
          "description": "Results per page, max 100. Default 20."
        },
        "offset": {
          "type": "integer",
          "description": "Page offset."
        }
      }
    },
    "name": "search_outlets",
    "title": "Search media outlets"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `pressguide error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class PressguideClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).PRESSGUIDE_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "pressguide", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): PressguideClient {
  return new PressguideClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new PressguideClient(deps).callTool(name, args);
}
