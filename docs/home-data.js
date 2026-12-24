// Real Velith sources for the front page. Generated from the repository files.
window.VELITH_HOME_CODE = {
  "generatedBy": "scripts (site build)",
  "files": {
    "hello": {
      "path": "examples/hello.vel",
      "source": "// The first Velith program.\nfn main() {\n    print(\"Hello, Velith!\")\n}\n",
      "lines": 5
    },
    "catalog": {
      "path": "examples/catalog.vel",
      "source": "// Structs, enums and match: describe boxes and round things.\nstruct Box {\n    width: Int,\n    height: Int,\n    label: String,\n}\n\nenum Shape {\n    Circle(Float),\n    Rect(Float, Float),\n    Square(Float),\n}\n\nfn area(s: Shape) -> Float {\n    return match s {\n        Shape::Circle(r) => 3.141592653589793 * r * r,\n        Shape::Rect(w, h) => w * h,\n        Shape::Square(side) => side * side,\n    }\n}\n\nfn describe(s: Shape) -> String {\n    return match s {\n        Shape::Circle(r) => \"circle r=\" + str(r) + \" area=\" + str(area(s)),\n        Shape::Rect(w, h) => \"rect \" + str(w) + \"x\" + str(h) + \" area=\" + str(area(s)),\n        Shape::Square(side) => \"square \" + str(side) + \" area=\" + str(area(s)),\n    }\n}\n\nfn box_area(b: Box) -> Int {\n    return b.width * b.height\n}\n\nfn main() {\n    var b = Box { width: 3, height: 4, label: \"crate\" }\n    print(b.label)\n    print(box_area(b))\n    b.width = 5\n    print(box_area(b))\n    print(describe(Shape::Circle(2.0)))\n    print(describe(Shape::Rect(2.0, 3.0)))\n    print(describe(Shape::Square(4.0)))\n}\n",
      "lines": 44
    },
    "errors": {
      "path": "examples/playground/errors.vel",
      "source": "// Result, `?` and match in one small program (v0.15).\nfn parse_age(text: String) -> Result<Int, String> {\n    let value = parse_int(text)?\n    if value < 0 {\n        return Result::Err(\"age must be zero or more\")\n    }\n    if value > 150 {\n        return Result::Err(\"age is too large: \" + from_int(value))\n    }\n    return Result::Ok(value)\n}\n\nfn describe(name: String, age: String) -> Result<String, String> {\n    let years = parse_age(age)?\n    return Result::Ok(name + \" is \" + from_int(years))\n}\n\nfn report(label: String, result: Result<String, String>) {\n    match result {\n        Result::Ok(text) => print(label + \" ok: \" + text),\n        Result::Err(err) => print(label + \" error: \" + err),\n    }\n}\n\nfn main() {\n    report(\"valid\", describe(\"Ada\", \"36\"))\n    report(\"bad text\", describe(\"Ada\", \"thirty\"))\n    report(\"negative\", describe(\"Ada\", \"-3\"))\n    print(\"fallback: \" + from_int(parse_int_or(\"not a number\", 0)))\n    let answer = parse_int(\"42\").expect(\"42 is an integer\")\n    print(\"answer: \" + from_int(answer))\n}\n",
      "lines": 33
    },
    "collections": {
      "path": "examples/playground/collections.vel",
      "source": "struct WordKey {\n    text: String,\n}\n\nfn (k: WordKey) hash() -> Int {\n    return len(k.text)\n}\n\nfn (k: WordKey) eq(other: WordKey) -> Bool {\n    return k.text == other.text\n}\n\nfn main() {\n    let counts: Map<String, Int> = Map::new()\n    let words: List<String> = [\"red\", \"blue\", \"red\", \"green\", \"blue\", \"red\"]\n    let bump = fn (n: Int) -> Int { n + 1 }\n    for word in words {\n        counts.update(word, 0, bump)\n    }\n    print(\"words: \" + from_int(counts.length()))\n    for key in counts.keys() {\n        print(key + \" = \" + from_int(counts.get_or(key, 0)))\n    }\n    let seen: Set<String> = Set::new()\n    for word in words {\n        seen.add(word)\n    }\n    print(\"unique: \" + from_int(seen.length()))\n    print(join(seen.to_list(), \", \"))\n    let lookup: Map<Int, String> = Map::new()\n    lookup.insert(1, \"one\")\n    lookup.insert(2, \"two\")\n    print(\"lookup 2: \" + lookup.get_or(2, \"missing\"))\n    print(\"has 3: \" + to_string(lookup.contains(3)))\n    // v0.19: user-defined struct keys with hash and eq methods.\n    let by_word: Map<WordKey, Int> = Map::new()\n    for word in words {\n        let key = WordKey { text: word }\n        by_word.update(key, 0, bump)\n    }\n    print(\"key red: \" + from_int(by_word.get_or(WordKey { text: \"red\" }, 0)))\n    print(\"key green: \" + from_int(by_word.get_or(WordKey { text: \"green\" }, 0)))\n    let keyed: Set<WordKey> = Set::new()\n    for word in words {\n        keyed.add(WordKey { text: word })\n    }\n    print(\"key unique: \" + from_int(keyed.length()))\n    // v0.19: tuples, destructuring and an anonymous function.\n    let pairs: List<tuple<String, Int>> = [(\"red\", 3), (\"blue\", 2), (\"green\", 1)]\n    let doubled = pairs.map(fn (p: tuple<String, Int>) -> tuple<String, Int> { (p.0, p.1 * 2) })\n    for (name, n) in doubled {\n        print(name + \" x2 = \" + from_int(n))\n    }\n    print(\"next red: \" + from_int(bump(counts.get_or(\"red\", 0))))\n}\n",
      "lines": 56
    },
    "json": {
      "path": "examples/playground/json.vel",
      "source": "import std::json as json\n\nfn main() {\n    let doc = json::parse(\"\\{\\\"name\\\":\\\"Ada\\\",\\\"tags\\\":[\\\"math\\\",\\\"code\\\"],\\\"active\\\":true\\}\").unwrap()\n    let edited = json::set(doc, \"name\", json::string(\"Grace\"))\n    let edited2 = json::set(edited, \"count\", json::integer(2))\n    let tags = json::get(edited2, \"tags\")\n    let tags2 = json::array_push(tags, json::string(\"json\"))\n    print(json::serialize(tags2))\n    print(json::serialize(edited2))\n}\n",
      "lines": 12
    },
    "helloLearn": {
      "path": "examples/learn/01_hello.vel",
      "source": "// Step 1: every Velith program starts at main.\nfn main() {\n    print(\"Hello, Velith!\")\n}\n",
      "lines": 5
    }
  }
};
