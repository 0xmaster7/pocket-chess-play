#include <algorithm>
#include <deque>
#include <sstream>
#include <string>
#include "bitboard.h"
#include "endgame.h"
#include "misc.h"
#include "position.h"
#include "search.h"
#include "thread.h"
#include "uci.h"

namespace PSQT { void init(); }

extern "C" {

void pocket_init() {
    UCI::init(Options);
    PSQT::init();
    Bitboards::init();
    Position::init();
    Bitbases::init();
    Endgames::init();
    Threads.set(1);
    Search::clear();
}

void pocket_new_game() { Search::clear(); }

const char* pocket_move(const char* history, int milliseconds, int level) {
    StateListPtr state(new std::deque<StateInfo>(1));
    Position position;
    position.set("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
                 false, &state->back(), Threads.main());

    std::istringstream input(history);
    for (std::string uci; input >> uci;) {
        Move move = UCI::to_move(position, uci);
        if (move == MOVE_NONE)
            return "";
        state->emplace_back();
        position.do_move(move, state->back());
    }

    Options["Skill Level"] = std::to_string(std::max(0, std::min(20, level)));
    Search::LimitsType limits;
    limits.movetime = std::max(20, std::min(1000, milliseconds));
    limits.startTime = now();
    Threads.start_thinking(position, state, limits);

    static std::string result;
    result = UCI::move(Threads.main()->rootMoves.front().pv.front(), false);
    return result.c_str();
}
}
